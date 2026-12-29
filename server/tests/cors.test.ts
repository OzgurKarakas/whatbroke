import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { env } from "../src/config/env.ts";

describe("CORS", () => {
  it("allows only the web origin, with credentials", async () => {
    const response = await request(app).get("/health").set("Origin", "https://evil.example");

    expect(response.headers["access-control-allow-origin"]).toBe(env.WEB_ORIGIN);
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
  });
});
