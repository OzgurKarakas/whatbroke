import type { ErrorRequestHandler } from "express";
import { isHttpError } from "http-errors";

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (isHttpError(err) && err.expose) {
    res.status(err.status).json({ error: { message: err.message } });
    return;
  }

  req.log.error(err);
  res.status(500).json({ error: { message: "Internal server error" } });
};
