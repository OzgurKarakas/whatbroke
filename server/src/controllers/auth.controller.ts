import type { CookieOptions, RequestHandler } from "express";
import { env } from "../config/env.ts";
import {
  loginUser,
  REFRESH_TOKEN_TTL_MS,
  registerUser,
  toPublicUser,
} from "../services/auth.service.ts";
import type { LoginInput, RegisterInput } from "../validations/auth.validation.ts";

const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/auth",
};

export const register: RequestHandler<unknown, unknown, RegisterInput> = async (req, res) => {
  const user = await registerUser(req.body);
  res.status(201).json({ user });
};

export const login: RequestHandler<unknown, unknown, LoginInput> = async (req, res) => {
  const { user, accessToken, refreshToken } = await loginUser(req.body);

  res.cookie("refreshToken", refreshToken, {
    ...refreshCookieOptions,
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
  res.json({ user, accessToken });
};

export const me: RequestHandler = (req, res) => {
  res.json({ user: toPublicUser(req.user!) });
};
