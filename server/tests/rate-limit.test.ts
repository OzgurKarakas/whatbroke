import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.ts";

describe("API rate limit", () => {
  it("returns 429 after 100 requests but leaves /health open", async () => {
    for (let i = 0; i < 100; i++) {
      const allowed = await request(app).get("/api/unknown");
      expect(allowed.status).toBe(404);
    }

    const blocked = await request(app).get("/api/unknown");
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      error: { message: "Too many requests, please try again later" },
    });

    const health = await request(app).get("/health");
    expect(health.status).toBe(200);
  });
});
