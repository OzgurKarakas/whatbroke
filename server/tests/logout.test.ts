import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { RefreshTokenModel } from "../src/models/refresh-token.model.ts";
import { UserModel } from "../src/models/user.model.ts";
import { useDatabase } from "./helpers/database.ts";

const credentials = { email: "ada@example.com", password: "kedi1234" };

async function loginAndGetCookie() {
  const response = await request(app).post("/api/auth/login").send(credentials);
  return response.headers["set-cookie"]?.[0]?.split(";")[0] ?? "";
}

describe("POST /api/auth/logout", () => {
  useDatabase();

  it("ends only the current session and clears the cookie", async () => {
    await UserModel.create(credentials);
    const phone = await loginAndGetCookie();
    const laptop = await loginAndGetCookie();

    const response = await request(app).post("/api/auth/logout").set("Cookie", phone);

    expect(response.status).toBe(204);
    expect(response.headers["set-cookie"]?.[0]).toMatch(/^refreshToken=;.*Path=\/api\/auth.*1970/);
    expect(await RefreshTokenModel.countDocuments()).toBe(1);

    const phoneRefresh = await request(app).post("/api/auth/refresh").set("Cookie", phone);
    const laptopRefresh = await request(app).post("/api/auth/refresh").set("Cookie", laptop);
    expect(phoneRefresh.status).toBe(401);
    expect(laptopRefresh.status).toBe(200);
  });

  it("returns 204 without a cookie", async () => {
    const response = await request(app).post("/api/auth/logout");

    expect(response.status).toBe(204);
  });
});
