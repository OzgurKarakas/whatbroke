import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { UserModel } from "../src/models/user.model.ts";
import { useDatabase } from "./helpers/database.ts";

const credentials = { email: "ada@example.com", password: "kedi1234" };

describe("POST /api/auth/register", () => {
  useDatabase();

  beforeAll(async () => {
    await UserModel.init();
  });

  it("creates a user and returns only public fields", async () => {
    const response = await request(app).post("/api/auth/register").send(credentials);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      user: {
        id: expect.any(String) as string,
        email: credentials.email,
        role: "user",
        createdAt: expect.any(String) as string,
      },
    });
    expect(await UserModel.countDocuments()).toBe(1);
  });

  it("ignores a role sent by the client", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ ...credentials, role: "admin" });

    const user = await UserModel.findOne({ email: credentials.email });

    expect(user?.role).toBe("user");
  });

  it("returns 409 when the email is already registered", async () => {
    await request(app).post("/api/auth/register").send(credentials);

    const response = await request(app).post("/api/auth/register").send(credentials);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: { message: "Email is already registered" } });
    expect(await UserModel.countDocuments()).toBe(1);
  });

  it("returns 400 and creates nothing when the input is invalid", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ email: "ada", password: "123" });

    expect(response.status).toBe(400);
    expect(await UserModel.countDocuments()).toBe(0);
  });
});
