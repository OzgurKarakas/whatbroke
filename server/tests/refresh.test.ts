import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { RefreshTokenModel } from "../src/models/refresh-token.model.ts";
import { UserModel } from "../src/models/user.model.ts";
import { useDatabase } from "./helpers/database.ts";

const credentials = { email: "ada@example.com", password: "kedi1234" };

function getCookie(response: request.Response) {
  return response.headers["set-cookie"]?.[0]?.split(";")[0] ?? "";
}

function refresh(cookie: string) {
  return request(app).post("/api/auth/refresh").set("Cookie", cookie);
}

describe("POST /api/auth/refresh", () => {
  useDatabase();

  let cookie: string;

  beforeEach(async () => {
    await UserModel.create(credentials);
    cookie = getCookie(await request(app).post("/api/auth/login").send(credentials));
  });

  it("returns a working access token and a new refresh token", async () => {
    const response = await refresh(cookie);

    expect(response.status).toBe(200);
    expect(getCookie(response)).toMatch(/^refreshToken=[\w-]{43}$/);
    expect(getCookie(response)).not.toBe(cookie);

    const { accessToken } = response.body as { accessToken: string };
    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${accessToken}`);
    expect(me.status).toBe(200);
  });

  it("accepts each refresh token only once", async () => {
    const first = await refresh(cookie);

    const reused = await refresh(cookie);
    const next = await refresh(getCookie(first));

    expect(reused.status).toBe(401);
    expect(next.status).toBe(200);
  });

  it("lets only one of two simultaneous requests succeed", async () => {
    const responses = await Promise.all([refresh(cookie), refresh(cookie)]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 401]);
  });

  it("returns 401 for an expired token that is not deleted yet", async () => {
    await RefreshTokenModel.updateOne({}, { expiresAt: new Date(Date.now() - 1000) });

    const response = await refresh(cookie);

    expect(response.status).toBe(401);
  });

  it("returns 401 for a missing or malformed cookie", async () => {
    const missing = await request(app).post("/api/auth/refresh");
    const malformed = await refresh(`refreshToken=${encodeURIComponent('j:{"a":1}')}`);

    expect(missing.status).toBe(401);
    expect(malformed.status).toBe(401);
  });

  it("returns 403 for a closed account", async () => {
    await UserModel.updateOne({ email: credentials.email }, { status: "closed" });

    const response = await refresh(cookie);

    expect(response.status).toBe(403);
  });
});
