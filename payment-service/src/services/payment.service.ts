import crypto from "crypto";
import axios from "axios";
import razorpay from "../config/razorpay";
import Order, { IOrder } from "../models/order.model";
import Payment from "../models/payment.model";
import Subscription from "../models/subscription.model";
import { config } from "../config";
import { AppError } from "../utils/app-error";
import logger from "../config/logger";

/* ================================================================== */
/*  CREATE ORDER (Razorpay)                                            */
/* ================================================================== */

interface CreateOrderInput {
  userId: string;
  organizationId: string;
  planId: string;
  amount: number;
  currency?: string;
  description?: string;
  metadata?: {
    planName?: string;
    classIds?: string[];
    billingCycle?: string;
    durationDays?: number;
  };
}

export const createOrder = async (input: CreateOrderInput): Promise<IOrder> => {
  const { userId, organizationId, planId, amount, currency = "INR", description = "", metadata } = input;

  // Create Razorpay order
  const rzpOrder = await razorpay.orders.create({
    amount, // in paise / smallest currency unit
    currency,
    receipt: `rcpt_${Date.now().toString(36)}_${userId.slice(-6)}`,
    notes: {
      userId,
      organizationId,
      planId,
    },
  });

  const order = await Order.create({
    userId,
    organizationId,
    planId,
    razorpayOrderId: rzpOrder.id,
    amount,
    currency,
    status: "created",
    description,
    metadata,
  });

  logger.info(`Order created: ${order._id} — Razorpay: ${rzpOrder.id} — ₹${amount / 100}`);
  return order;
};

/* ================================================================== */
/*  VERIFY PAYMENT (after Razorpay checkout)                           */
/* ================================================================== */

interface VerifyPaymentInput {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  userId: string;
}

export const verifyPayment = async (input: VerifyPaymentInput) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, userId } = input;

  // 1. Verify signature
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSig = crypto
    .createHmac("sha256", config.razorpay.keySecret)
    .update(body)
    .digest("hex");

  if (expectedSig !== razorpaySignature) {
    throw new AppError("Invalid payment signature", 400, "INVALID_SIGNATURE");
  }

  // 2. Find order
  const order = await Order.findOne({ razorpayOrderId });
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  if (order.userId.toString() !== userId) {
    throw new AppError("Order does not belong to this user", 403);
  }

  // 3. Fetch payment details from Razorpay
  const rzpPayment = await razorpay.payments.fetch(razorpayPaymentId);

  // 4. Save payment record
  const payment = await Payment.create({
    orderId: order._id,
    userId: order.userId,
    organizationId: order.organizationId,
    razorpayPaymentId,
    razorpayOrderId,
    razorpaySignature,
    amount: order.amount,
    currency: order.currency,
    method: rzpPayment.method || "",
    status: "captured",
    fee: (rzpPayment as any).fee || 0,
    tax: (rzpPayment as any).tax || 0,
    email: (rzpPayment as any).email || "",
    contact: (rzpPayment as any).contact || "",
    rawPayload: rzpPayment,
  });

  // 5. Update order
  order.status = "paid";
  order.paidAt = new Date();
  order.attempts += 1;
  await order.save();

  // 6. Create subscription
  const durationDays = order.metadata?.durationDays || 30;
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + durationDays);

  const subscription = await Subscription.create({
    userId: order.userId,
    organizationId: order.organizationId,
    planId: order.planId,
    paymentId: payment._id,
    status: "active",
    startDate,
    endDate,
    billingCycle: order.metadata?.billingCycle || "monthly",
  });

  // 7. Notify class-service to enroll student (fire-and-forget)
  try {
    if (order.metadata?.classIds?.length) {
      for (const classId of order.metadata.classIds) {
        await axios.post(
          `${config.classServiceUrl}/api/classes/${classId}/enroll`,
          {
            planId: order.planId.toString(),
            paymentId: payment._id.toString(),
            expiresAt: endDate.toISOString(),
          },
          {
            headers: {
              "x-user-id": userId,
              "x-user-email": payment.email,
              "x-user-role": "student",
            },
            timeout: 5000,
          }
        );
      }
    }
  } catch (err: any) {
    logger.error(`Failed to auto-enroll after payment: ${err.message}`);
  }

  // 8. Notify notification-service (fire-and-forget)
  try {
    await axios.post(
      `${config.notificationServiceUrl}/api/notifications/send`,
      {
        userId,
        type: "payment_success",
        title: "Payment Successful",
        message: `Your payment of ₹${order.amount / 100} was successful. Subscription active until ${endDate.toLocaleDateString("en-IN")}.`,
        metadata: {
          orderId: order._id.toString(),
          paymentId: payment._id.toString(),
          amount: order.amount,
        },
      },
      { timeout: 5000 }
    );
  } catch (err: any) {
    logger.error(`Failed to send payment notification: ${err.message}`);
  }

  logger.info(`Payment verified: ${razorpayPaymentId} — subscription ${subscription._id}`);
  return { order, payment, subscription };
};

/* ================================================================== */
/*  REFUND                                                             */
/* ================================================================== */

export const initiateRefund = async (
  paymentId: string,
  userId: string,
  amount?: number,
  reason?: string
) => {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new AppError("Payment not found", 404);
  }

  const refundAmount = amount || payment.amount;
  if (refundAmount > payment.amount - payment.refundedAmount) {
    throw new AppError("Refund amount exceeds paid amount", 400);
  }

  // Razorpay refund
  const rzpRefund = await razorpay.payments.refund(payment.razorpayPaymentId, {
    amount: refundAmount,
    notes: { reason: reason || "Customer requested refund", userId },
  });

  // Update payment
  payment.refundedAmount += refundAmount;
  payment.status =
    payment.refundedAmount >= payment.amount ? "refunded" : "partially_refunded";
  await payment.save();

  // Update order
  const order = await Order.findById(payment.orderId);
  if (order && payment.status === "refunded") {
    order.status = "refunded";
    await order.save();
  }

  // Cancel subscription if full refund
  if (payment.status === "refunded") {
    await Subscription.findOneAndUpdate(
      { paymentId: payment._id, status: "active" },
      { status: "cancelled", cancelledAt: new Date(), cancelReason: reason || "Refunded" }
    );
  }

  logger.info(`Refund initiated: ₹${refundAmount / 100} on payment ${payment.razorpayPaymentId}`);
  return { refund: rzpRefund, payment };
};

/* ================================================================== */
/*  QUERY HELPERS                                                      */
/* ================================================================== */

export const getOrderById = async (orderId: string) => {
  const order = await Order.findById(orderId);
  if (!order) throw new AppError("Order not found", 404);
  return order;
};

export const getUserOrders = async (userId: string, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments({ userId }),
  ]);
  return { orders, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

export const getUserPayments = async (userId: string, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const [payments, total] = await Promise.all([
    Payment.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Payment.countDocuments({ userId }),
  ]);
  return { payments, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

export const getUserSubscriptions = async (userId: string, status?: string) => {
  const filter: Record<string, any> = { userId };
  if (status) filter.status = status;
  return Subscription.find(filter).sort({ createdAt: -1 }).lean();
};

export const getSubscriptionById = async (subId: string) => {
  const sub = await Subscription.findById(subId);
  if (!sub) throw new AppError("Subscription not found", 404);
  return sub;
};

/* ================================================================== */
/*  ORG REVENUE                                                        */
/* ================================================================== */

export const getOrgRevenue = async (
  organizationId: string,
  from?: Date,
  to?: Date
) => {
  const match: Record<string, any> = {
    organizationId: new (mongoose.Types.ObjectId as any)(organizationId),
    status: "captured",
  };
  if (from || to) {
    match.createdAt = {};
    if (from) match.createdAt.$gte = from;
    if (to) match.createdAt.$lte = to;
  }

  const result = await Payment.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: "$amount" },
        totalFees: { $sum: "$fee" },
        totalTax: { $sum: "$tax" },
        count: { $sum: 1 },
      },
    },
  ]);

  return result[0] || { totalRevenue: 0, totalFees: 0, totalTax: 0, count: 0 };
};

import mongoose from "mongoose";
