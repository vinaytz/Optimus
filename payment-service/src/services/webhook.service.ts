import crypto from "crypto";
import { Request, Response } from "express";
import Order from "../models/order.model";
import Payment from "../models/payment.model";
import Subscription from "../models/subscription.model";
import { config } from "../config";
import logger from "../config/logger";

/**
 * Razorpay sends webhooks for payment events.
 * This handler verifies signature and processes events.
 */
export const handleWebhook = async (req: Request, res: Response) => {
  try {
    const signature = req.headers["x-razorpay-signature"] as string;
    if (!signature) {
      res.status(400).json({ success: false, message: "Missing signature" });
      return;
    }

    // Verify webhook signature
    const expectedSig = crypto
      .createHmac("sha256", config.razorpay.webhookSecret)
      .update(JSON.stringify(req.body))
      .digest("hex");

    if (expectedSig !== signature) {
      logger.warn("Webhook signature verification failed");
      res.status(400).json({ success: false, message: "Invalid signature" });
      return;
    }

    const event = req.body.event as string;
    const payload = req.body.payload;

    logger.info(`Webhook received: ${event}`);

    switch (event) {
      case "payment.captured": {
        const rzpPayment = payload.payment.entity;
        await handlePaymentCaptured(rzpPayment);
        break;
      }
      case "payment.failed": {
        const rzpPayment = payload.payment.entity;
        await handlePaymentFailed(rzpPayment);
        break;
      }
      case "refund.processed": {
        const rzpRefund = payload.refund.entity;
        await handleRefundProcessed(rzpRefund);
        break;
      }
      default:
        logger.debug(`Unhandled webhook event: ${event}`);
    }

    res.json({ success: true });
  } catch (error) {
    logger.error("Webhook processing error:", error);
    res.status(500).json({ success: false, message: "Webhook processing failed" });
  }
};

/* ------------------------------------------------------------------ */

async function handlePaymentCaptured(rzpPayment: any) {
  const order = await Order.findOne({ razorpayOrderId: rzpPayment.order_id });
  if (!order) {
    logger.warn(`Webhook: Order not found for ${rzpPayment.order_id}`);
    return;
  }

  // Idempotency: if already paid, skip
  if (order.status === "paid") return;

  order.status = "paid";
  order.paidAt = new Date();
  order.attempts += 1;
  await order.save();

  logger.info(`Webhook: Order ${order._id} marked paid via webhook`);
}

async function handlePaymentFailed(rzpPayment: any) {
  const order = await Order.findOne({ razorpayOrderId: rzpPayment.order_id });
  if (!order) return;

  order.status = "failed";
  order.attempts += 1;
  await order.save();

  logger.info(`Webhook: Order ${order._id} marked failed`);
}

async function handleRefundProcessed(rzpRefund: any) {
  const payment = await Payment.findOne({
    razorpayPaymentId: rzpRefund.payment_id,
  });
  if (!payment) return;

  payment.refundedAmount += rzpRefund.amount;
  payment.status =
    payment.refundedAmount >= payment.amount ? "refunded" : "partially_refunded";
  await payment.save();

  if (payment.status === "refunded") {
    const order = await Order.findById(payment.orderId);
    if (order) {
      order.status = "refunded";
      await order.save();
    }
    await Subscription.findOneAndUpdate(
      { paymentId: payment._id, status: "active" },
      { status: "cancelled", cancelledAt: new Date(), cancelReason: "Refunded via webhook" }
    );
  }

  logger.info(`Webhook: Refund processed on payment ${payment.razorpayPaymentId}`);
}
