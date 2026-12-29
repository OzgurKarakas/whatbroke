import type { CookieOptions, Request, RequestHandler, Response } from "express";
import { env } from "../config/env.ts";
import {
  loginUser,
  logoutUser,
  REFRESH_TOKEN_TTL_MS,
  refreshSession,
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

function setRefreshCookie(res: Response, refreshToken: string) {
  res.cookie("refreshToken", refreshToken, {
    ...refreshCookieOptions,
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
}

function getRefreshCookie(req: Request) {
  const { refreshToken } = req.cookies as Record<string, unknown>;
  return typeof refreshToken === "string" ? refreshToken : undefined;
}

export const register: RequestHandler<unknown, unknown, RegisterInput> = async (req, res) => {
  const user = await registerUser(req.body);
  res.status(201).json({ user });
};

export const login: RequestHandler<unknown, unknown, LoginInput> = async (req, res) => {
  const { user, accessToken, refreshToken } = await loginUser(req.body);

  setRefreshCookie(res, refreshToken);
  res.json({ user, accessToken });
};

export const refresh: RequestHandler = async (req, res) => {
  const { user, accessToken, refreshToken } = await refreshSession(getRefreshCookie(req));

  setRefreshCookie(res, refreshToken);
  res.json({ user, accessToken });
};

export const me: RequestHandler = (req, res) => {
  res.json({ user: toPublicUser(req.user!) });
};

export const logout: RequestHandler = async (req, res) => {
  await logoutUser(getRefreshCookie(req));

  res.clearCookie("refreshToken", refreshCookieOptions);
  res.status(204).end();
};
