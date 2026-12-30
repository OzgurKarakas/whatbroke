import { SignJWT } from "jose";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { env } from "../src/config/env.ts";
import { UserModel } from "../src/models/user.model.ts";
import { signAccessToken } from "../src/utils/jwt.ts";
import { useDatabase } from "./helpers/database.ts";

const credentials = { email: "ada@example.com", password: "kedi1234" };

function getMe(authorization: string) {
  return request(app).get("/api/auth/me").set("Authorization", authorization);
}

describe("GET /api/auth/me", () => {
  useDatabase();

  it("returns the logged in user", async () => {
    await UserModel.create(credentials);
    const login = await request(app).post("/api/auth/login").send(credentials);
    const { user, accessToken } = login.body as { user: object; accessToken: string };

    const response = await getMe(`Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ user });
  });

  it("returns 401 without a token", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
  });

  it("returns 401 for a token we did not sign", async () => {
    const response = await getMe("Bearer not-a-real-token");

    expect(response.status).toBe(401);
  });

  it("returns 401 for an expired token", async () => {
    const user = await UserModel.create(credentials);
    const expired = await new SignJWT()
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(user.id)
      .setExpirationTime(new Date(Date.now() - 60_000))
      .sign(new TextEncoder().encode(env.JWT_ACCESS_SECRET));

    const response = await getMe(`Bearer ${expired}`);

    expect(response.status).toBe(401);
  });

  it("returns 401 when the user no longer exists", async () => {
    const user = await UserModel.create(credentials);
    const token = await signAccessToken(user.id);
    await user.deleteOne();

    const response = await getMe(`Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it("returns 403 when the account is closed after login", async () => {
    const user = await UserModel.create(credentials);
    const token = await signAccessToken(user.id);
    user.status = "closed";
    await user.save();

    const response = await getMe(`Bearer ${token}`);

    expect(response.status).toBe(403);
  });
});
