import express from "express";
import cors from "cors";
import morgan from "morgan";
import paymentRoutes from "./routes/payment.routes";

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

/* Health */
app.get("/api/health", (_req, res) => {
  res.json({ success: true, service: "payment-service", uptime: process.uptime(), timestamp: new Date().toISOString() });
});

/* Routes */
app.use("/api/payments", paymentRoutes);
app.use("/payments", paymentRoutes);

/* 404 */
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

export default app;
