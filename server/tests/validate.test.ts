import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { errorHandler } from "../src/middlewares/error-handler.ts";
import { validateBody } from "../src/middlewares/validate.ts";
import { registerSchema } from "../src/validations/auth.validation.ts";

const app = express();
app.use(express.json());
app.post("/", validateBody(registerSchema), (req, res) => {
  res.json(req.body);
});
app.use(errorHandler);

describe("validateBody", () => {
  it("passes on cleaned data without unknown fields", async () => {
    const response = await request(app)
      .post("/")
      .send({ email: " Ada@Example.com ", password: "kedi1234", role: "admin" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ email: "ada@example.com", password: "kedi1234" });
  });

  it("returns 400 and lists every invalid field", async () => {
    const response = await request(app).post("/").send({ email: "ada", password: "123" });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      error: {
        message: "Validation failed",
        details: [{ field: "email" }, { field: "password" }],
      },
    });
  });

  it("returns 400 when the body is missing", async () => {
    const response = await request(app).post("/");

    expect(response.status).toBe(400);
  });
});
