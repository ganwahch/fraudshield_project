import express from "express";
import cors from "cors";
import morgan from "morgan";

import authRoutes from "./routes/authRoutes.js";
import walletRoutes from "./routes/walletRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import alertRoutes from "./routes/alertRoutes.js";
import caseRoutes from "./routes/caseRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// ---- Global middleware ----
// Allow the configured client URL, plus any localhost port during development.
const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // allow curl / server-to-server
      if (
        clientUrl === "*" ||
        clientUrl === origin ||
        /^http:\/\/localhost:\d+$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(morgan("dev")); // request logger

// ---- Health check ----
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "FraudShield API", time: new Date() });
});

// ---- Feature routes ----
app.use("/api/auth", authRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api", transactionRoutes); // /api/transfers, /api/transactions...
app.use("/api/alerts", alertRoutes);
app.use("/api/cases", caseRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/users", userRoutes);

// ---- Error handling (must be LAST) ----
app.use(notFound);
app.use(errorHandler);

export default app;
