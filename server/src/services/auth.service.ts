import { createHash, randomBytes } from "node:crypto";
import argon2 from "argon2";
import createError from "http-errors";
import mongoose from "mongoose";
import { RefreshTokenModel } from "../models/refresh-token.model.ts";
import { UserModel, type UserDocument } from "../models/user.model.ts";
import { signAccessToken } from "../utils/jwt.ts";
import type { LoginInput, RegisterInput } from "../validations/auth.validation.ts";

export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function toPublicUser(user: UserDocument) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: RegisterInput) {
  try {
    const user = await UserModel.create(input);
    return toPublicUser(user);
  } catch (error) {
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      throw createError(409, "Email is already registered");
    }
    throw error;
  }
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function createSession(user: UserDocument) {
  const refreshToken = randomBytes(32).toString("base64url");

  await RefreshTokenModel.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });

  return {
    user: toPublicUser(user),
    accessToken: await signAccessToken(user.id),
    refreshToken,
  };
}

export async function loginUser({ email, password }: LoginInput) {
  const user = await UserModel.findOne({ email }).select("+password");

  if (!user || !(await argon2.verify(user.password, password))) {
    throw createError(401, "Invalid email or password");
  }

  if (user.status === "closed") {
    throw createError(403, "Account is closed");
  }

  return createSession(user);
}

export async function refreshSession(refreshToken: string | undefined) {
  if (!refreshToken) {
    throw createError(401, "Authentication required");
  }

  const stored = await RefreshTokenModel.findOneAndDelete({ tokenHash: hashToken(refreshToken) });

  if (!stored || stored.expiresAt <= new Date()) {
    throw createError(401, "Invalid or expired token");
  }

  const user = await UserModel.findById(stored.user);

  if (!user) {
    throw createError(401, "Invalid or expired token");
  }

  if (user.status === "closed") {
    throw createError(403, "Account is closed");
  }

  return createSession(user);
}

export async function logoutUser(refreshToken: string | undefined) {
  if (!refreshToken) return;
  await RefreshTokenModel.deleteOne({ tokenHash: hashToken(refreshToken) });
}
