import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { UserModel } from "../src/models/user.model.ts";
import { useDatabase } from "./helpers/database.ts";

const credentials = { email: "ada@example.com", password: "kedi1234" };

function login(password: string) {
  return request(app)
    .post("/api/auth/login")
    .send({ ...credentials, password });
}

describe("login rate limit", () => {
  useDatabase();

  it("blocks after 10 failed attempts and does not count successful ones", async () => {
    await UserModel.create(credentials);

    const success = await login(credentials.password);
    expect(success.status).toBe(200);

    for (let i = 0; i < 10; i++) {
      const failed = await login("wrong");
      expect(failed.status).toBe(401);
    }

    const blocked = await login(credentials.password);
    expect(blocked.status).toBe(429);
  });
});
