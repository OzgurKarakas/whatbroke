import express from "express";
import { pinoHttp } from "pino-http";
import { logger } from "./utils/logger.ts";

export const app = express();

app.use(
  pinoHttp({
    logger,
    redact: ["req.headers.authorization", "req.headers.cookie", 'res.headers["set-cookie"]'],
  }),
);

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});
