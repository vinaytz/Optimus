import { Request, Response } from "express";
import * as paymentService from "../services/payment.service";
import { AppError } from "../utils/app-error";

const handleError = (res: Response, error: unknown) => {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ success: false, message: error.message, code: error.code });
  }
  console.error(error);
  return res.status(500).json({ success: false, message: "Internal server error" });
};

/* ------------------------------------------------------------------ */

export const createOrder = async (req: Request, res: Response) => {
  try {
    const order = await paymentService.createOrder({
      userId: req.user!.userId,
      ...req.body,
    });
    res.status(201).json({
      success: true,
      message: "Order created",
      data: {
        order: {
          _id: order._id,
          razorpayOrderId: order.razorpayOrderId,
          amount: order.amount,
          currency: order.currency,
          status: order.status,
        },
      },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const result = await paymentService.verifyPayment({
      ...req.body,
      userId: req.user!.userId,
    });
    res.json({
      success: true,
      message: "Payment verified and subscription activated",
      data: {
        order: { _id: result.order._id, status: result.order.status },
        payment: { _id: result.payment._id, status: result.payment.status },
        subscription: {
          _id: result.subscription._id,
          status: result.subscription.status,
          endDate: result.subscription.endDate,
        },
      },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const initiateRefund = async (req: Request, res: Response) => {
  try {
    const result = await paymentService.initiateRefund(
      req.params.paymentId,
      req.user!.userId,
      req.body.amount,
      req.body.reason
    );
    res.json({
      success: true,
      message: "Refund initiated",
      data: { refund: result.refund, payment: { status: result.payment.status, refundedAmount: result.payment.refundedAmount } },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const getOrderById = async (req: Request, res: Response) => {
  try {
    const order = await paymentService.getOrderById(req.params.orderId);
    res.json({ success: true, data: { order } });
  } catch (err) {
    handleError(res, err);
  }
};

export const getMyOrders = async (req: Request, res: Response) => {
  try {
    const result = await paymentService.getUserOrders(
      req.user!.userId,
      Number(req.query.page) || 1,
      Number(req.query.limit) || 20
    );
    res.json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
};

export const getMyPayments = async (req: Request, res: Response) => {
  try {
    const result = await paymentService.getUserPayments(
      req.user!.userId,
      Number(req.query.page) || 1,
      Number(req.query.limit) || 20
    );
    res.json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
};

export const getMySubscriptions = async (req: Request, res: Response) => {
  try {
    const subs = await paymentService.getUserSubscriptions(
      req.user!.userId,
      req.query.status as string | undefined
    );
    res.json({ success: true, data: { subscriptions: subs } });
  } catch (err) {
    handleError(res, err);
  }
};

export const getSubscriptionById = async (req: Request, res: Response) => {
  try {
    const sub = await paymentService.getSubscriptionById(req.params.subscriptionId);
    res.json({ success: true, data: { subscription: sub } });
  } catch (err) {
    handleError(res, err);
  }
};

export const getOrgRevenue = async (req: Request, res: Response) => {
  try {
    const revenue = await paymentService.getOrgRevenue(
      req.query.organizationId as string,
      req.query.from ? new Date(req.query.from as string) : undefined,
      req.query.to ? new Date(req.query.to as string) : undefined
    );
    res.json({ success: true, data: { revenue } });
  } catch (err) {
    handleError(res, err);
  }
};
