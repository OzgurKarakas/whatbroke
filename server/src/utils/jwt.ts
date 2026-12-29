import { SignJWT } from "jose";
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
