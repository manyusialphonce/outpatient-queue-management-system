import express from "express";
import session from "express-session";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import healthRouter from "./routes/health.js";
import queueRouter from "./routes/queue.js";

export const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: "draft-8", legacyHeaders: false }));
app.use(session({
  name: process.env.SESSION_COOKIE_NAME || "oqms.sid",
  secret: process.env.SESSION_SECRET || "development-only-change-this-secret-32",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use("/api/v1/health", healthRouter);
app.use("/api/v1/queue", queueRouter);
app.use((_req, res) => res.status(404).json({ error: "NOT_FOUND" }));
app.use((error, _req, res, _next) => {
  if (error?.name === "ZodError") return res.status(400).json({ error: "VALIDATION_ERROR", details: error.issues });
  const status = Number.isInteger(error.status) ? error.status : 500;
  res.status(status).json({ error: status === 500 ? "INTERNAL_SERVER_ERROR" : error.message });
});
