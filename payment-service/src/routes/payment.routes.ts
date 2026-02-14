import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import * as ctrl from "../controllers/payment.controller";
import { handleWebhook } from "../services/webhook.service";
import * as v from "../validators";

const router = Router();

/* ================================================================== */
/*  WEBHOOK (no auth — Razorpay signs it)                              */
/* ================================================================== */
router.post("/webhook", handleWebhook);

/* ================================================================== */
/*  ORDERS                                                             */
/* ================================================================== */
router.post(
  "/orders",
  authenticate,
  authorize("student"),
  v.createOrderValidator,
  validate,
  ctrl.createOrder
);

router.get("/orders/me", authenticate, v.paginationQuery, validate, ctrl.getMyOrders);
router.get("/orders/:orderId", authenticate, v.orderIdParam, validate, ctrl.getOrderById);

/* ================================================================== */
/*  PAYMENT VERIFICATION                                               */
/* ================================================================== */
router.post(
  "/verify",
  authenticate,
  authorize("student"),
  v.verifyPaymentValidator,
  validate,
  ctrl.verifyPayment
);

/* ================================================================== */
/*  PAYMENTS                                                           */
/* ================================================================== */
router.get("/payments/me", authenticate, v.paginationQuery, validate, ctrl.getMyPayments);

/* ================================================================== */
/*  REFUND                                                             */
/* ================================================================== */
router.post(
  "/payments/:paymentId/refund",
  authenticate,
  authorize("org_owner", "admin"),
  v.refundValidator,
  validate,
  ctrl.initiateRefund
);

/* ================================================================== */
/*  SUBSCRIPTIONS                                                      */
/* ================================================================== */
router.get("/subscriptions/me", authenticate, ctrl.getMySubscriptions);
router.get(
  "/subscriptions/:subscriptionId",
  authenticate,
  v.subscriptionIdParam,
  validate,
  ctrl.getSubscriptionById
);

/* ================================================================== */
/*  REVENUE (org_owner)                                                */
/* ================================================================== */
router.get(
  "/revenue",
  authenticate,
  authorize("org_owner", "admin"),
  v.revenueQuery,
  validate,
  ctrl.getOrgRevenue
);

export default router;
