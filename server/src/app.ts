import express from "express";
import { pinoHttp } from "pino-http";
import { logger } from "./utils/logger.ts";
import helmet from "helmet";
import { env } from "./config/env.ts";
import cors from "cors";
import cookieParser from "cookie-parser";
import { notFound } from "./middlewares/not-found.ts";
import { errorHandler } from "./middlewares/error-handler.ts";
import { apiLimiter } from "./middlewares/rate-limit.ts";
import { authRouter } from "./routes/auth.route.ts";
import { appRouter } from "./routes/app.route.ts";

export const app = express();

app.use(
  pinoHttp({
    logger,
    redact: ["req.headers.authorization", "req.headers.cookie", 'res.headers["set-cookie"]'],
  }),
);

app.use(helmet());
app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));

app.use("/api", apiLimiter);

app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/apps", appRouter);

app.use(notFound);
app.use(errorHandler);
