import type { RequestHandler } from "express";
import createError from "http-errors";
import { UserModel, type UserDocument } from "../models/user.model.ts";
import { verifyAccessToken } from "../utils/jwt.ts";

declare module "express-serve-static-core" {
  interface Request {
    user?: UserDocument;
  }
}

export const authenticate: RequestHandler = async (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token) {
    throw createError(401, "Authentication required");
  }

  const userId = await verifyAccessToken(token);
  const user = await UserModel.findById(userId);

  if (!user) {
    throw createError(401, "Invalid or expired token");
  }

  if (user.status === "closed") {
    throw createError(403, "Account is closed");
  }

  req.user = user;
  next();
};
