import type { RequestHandler } from "express";
import createError from "http-errors";
import type { User } from "../models/user.model.ts";

export const requireRole = (...roles: User["role"][]): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) {
      throw createError(401, "Authentication required");
    }
    if (!roles.includes(req.user.role)) {
      throw createError(403, "Insufficient permissions");
    }

    next();
  };
};
