import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { RefreshTokenModel } from "../src/models/refresh-token.model.ts";
import { UserModel } from "../src/models/user.model.ts";
import { useDatabase } from "./helpers/database.ts";

const credentials = { email: "ada@example.com", password: "kedi1234" };

function login(body: object) {
  return request(app).post("/api/auth/login").send(body);
}

describe("POST /api/auth/login", () => {
  useDatabase();

  beforeEach(async () => {
    await UserModel.create(credentials);
  });

  it("returns the user and an access token, without the refresh token", async () => {
    const response = await login(credentials);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: {
        id: expect.any(String) as string,
        email: credentials.email,
        role: "user",
        createdAt: expect.any(String) as string,
      },
      accessToken: expect.any(String) as string,
    });
  });

  it("sets the refresh token as a protected cookie and stores only its hash", async () => {
    const response = await login(credentials);

    const cookie = response.headers["set-cookie"]?.[0] ?? "";
    expect(cookie).toMatch(/^refreshToken=[\w-]{43};/);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Path=/api/auth");

    const stored = await RefreshTokenModel.find();
    expect(stored).toHaveLength(1);
    expect(cookie).not.toContain(stored[0]!.tokenHash);
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    const wrongPassword = await login({ ...credentials, password: "wrong" });
    const unknownEmail = await login({ ...credentials, email: "bob@example.com" });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
    expect(await RefreshTokenModel.countDocuments()).toBe(0);
  });

  it("returns 403 for a closed account", async () => {
    await UserModel.updateOne({ email: credentials.email }, { status: "closed" });

    const response = await login(credentials);

    expect(response.status).toBe(403);
    expect(await RefreshTokenModel.countDocuments()).toBe(0);
  });
});
