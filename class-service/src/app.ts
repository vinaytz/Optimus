import express from "express";
import cors from "cors";
import morgan from "morgan";
import classRoutes from "./routes/class.routes";
import sessionRoutes from "./routes/session.routes";
import enrollmentRoutes from "./routes/enrollment.routes";
import { authenticate } from "./middleware/auth.middleware";
import * as enrollCtrl from "./controllers/enrollment.controller";

const app = express();

/* ------------------------------------------------------------------ */
/*  MIDDLEWARE                                                         */
/* ------------------------------------------------------------------ */

app.use(cors());
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

/* ------------------------------------------------------------------ */
/*  HEALTH CHECK                                                       */
/* ------------------------------------------------------------------ */

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    service: "class-service",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

/* ------------------------------------------------------------------ */
/*  ROUTES                                                             */
/* ------------------------------------------------------------------ */

// --- Via gateway ---
app.use("/api/classes", classRoutes);
app.use("/api/classes/:classId/sessions", sessionRoutes);
app.use("/api/classes/:classId/enroll", enrollmentRoutes);

// Student's own enrollments (top-level, not nested)
app.get("/api/classes/me/enrolled", authenticate, enrollCtrl.getMyEnrollments);

// --- Direct access ---
app.use("/classes", classRoutes);
app.use("/classes/:classId/sessions", sessionRoutes);
app.use("/classes/:classId/enroll", enrollmentRoutes);
app.get("/classes/me/enrolled", authenticate, enrollCtrl.getMyEnrollments);

/* ------------------------------------------------------------------ */
/*  404                                                                */
/* ------------------------------------------------------------------ */

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

export default app;
