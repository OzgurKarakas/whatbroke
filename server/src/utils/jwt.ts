import createError from "http-errors";
import { jwtVerify, SignJWT } from "jose";
import { env } from "../config/env.ts";

const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

export function signAccessToken(userId: string) {
  return new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);
}
export async function verifyAccessToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    return payload.sub;
  } catch {
    throw createError(401, "Invalid or expired token");
  }
}
