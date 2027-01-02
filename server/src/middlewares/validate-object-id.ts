import type { RequestHandler } from "express";
import createError from "http-errors";
import { isValidObjectId } from "mongoose";

export function validateObjectId(name: string): RequestHandler {
  return (req, _res, next) => {
    if (!isValidObjectId(req.params[name])) {
      throw createError(400, `Invalid ${name}`);
    }

    next();
  };
}
