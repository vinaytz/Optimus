import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.route";

const app = express();

/* ─── Global middleware ─────────────────────────────── */
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));

/* ─── Routes ────────────────────────────────────────── */

// Mount auth routes under /api/auth (matching gateway path rewrite)
app.use("/api/auth", authRoutes);

// Also keep the legacy /auth mount for backward compatibility
app.use("/auth", authRoutes);

// Root health endpoint
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    service: "auth-service",
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

/* ─── 404 ───────────────────────────────────────────── */
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found on auth-service",
  });
});

export default app;
