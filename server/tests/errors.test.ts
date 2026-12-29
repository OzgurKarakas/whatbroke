import express from "express";
import createError from "http-errors";
import { pinoHttp } from "pino-http";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { errorHandler } from "../src/middlewares/error-handler.ts";
import { logger } from "../src/utils/logger.ts";

function createAppThatThrows(error: Error) {
  const throwingApp = express();
  throwingApp.use(pinoHttp({ logger }));
  throwingApp.get("/", () => {
    throw error;
  });
  throwingApp.use(errorHandler);
  return throwingApp;
}

describe("error handling", () => {
  it("returns 404 for an unknown route", async () => {
    const response = await request(app).get("/unknown");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: { message: "Route not found" } });
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await request(app)
      .post("/health")
      .set("Content-Type", "application/json")
      .send('{"broken":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: { message: expect.any(String) as string } });
  });

  it("returns the status and message of an HTTP error", async () => {
    const throwingApp = createAppThatThrows(createError(409, "Already tracked"));

    const response = await request(throwingApp).get("/");

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: { message: "Already tracked" } });
  });

  it("hides the details of an unexpected error", async () => {
    const throwingApp = createAppThatThrows(new Error("secret database details"));

    const response = await request(throwingApp).get("/");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: { message: "Internal server error" } });
  });
});
