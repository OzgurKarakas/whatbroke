import { rateLimit } from "express-rate-limit";
import createError from "http-errors";

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(createError(429, "Too many requests, please try again later"));
  },
});
