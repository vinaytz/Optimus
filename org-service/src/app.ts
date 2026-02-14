import express from "express";
import cors from "cors";
import morgan from "morgan";
import orgRoutes from "./routes/organization.routes";
import memberRoutes from "./routes/member.routes";
import planRoutes from "./routes/plan.routes";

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
    service: "org-service",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

/* ------------------------------------------------------------------ */
/*  ROUTES                                                             */
/* ------------------------------------------------------------------ */

// Mounted at /api/org via gateway; also at /org for direct access
app.use("/api/org", orgRoutes);
app.use("/api/org/:orgId/teachers", memberRoutes);
app.use("/api/org/:orgId/plans", planRoutes);

// Backward compatible direct mounts
app.use("/org", orgRoutes);
app.use("/org/:orgId/teachers", memberRoutes);
app.use("/org/:orgId/plans", planRoutes);

/* ------------------------------------------------------------------ */
/*  404                                                                */
/* ------------------------------------------------------------------ */

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

export default app;
