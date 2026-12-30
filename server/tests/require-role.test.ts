import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { authenticate } from "../src/middlewares/authenticate.ts";
import { errorHandler } from "../src/middlewares/error-handler.ts";
import { requireRole } from "../src/middlewares/require-role.ts";
import { UserModel, type User } from "../src/models/user.model.ts";
import { signAccessToken } from "../src/utils/jwt.ts";
import { useDatabase } from "./helpers/database.ts";

const app = express();
app.get("/admin", authenticate, requireRole("admin"), (_req, res) => {
  res.json({ ok: true });
});
app.get("/shared", authenticate, requireRole("admin", "user"), (_req, res) => {
  res.json({ ok: true });
});
app.get("/unauthenticated", requireRole("admin"), (_req, res) => {
  res.json({ ok: true });
});
app.use(errorHandler);

async function createUser(role: User["role"]) {
  const user = await UserModel.create({ email: `${role}@example.com`, password: "kedi1234", role });
  return { user, authorization: `Bearer ${await signAccessToken(user.id)}` };
}

describe("requireRole", () => {
  useDatabase();

  it("lets an admin through", async () => {
    const { authorization } = await createUser("admin");

    const response = await request(app).get("/admin").set("Authorization", authorization);

    expect(response.status).toBe(200);
  });

  it("returns 403 for a user without the role", async () => {
    const { authorization } = await createUser("user");

    const response = await request(app).get("/admin").set("Authorization", authorization);

    expect(response.status).toBe(403);
  });

  it("accepts any of the listed roles", async () => {
    const { authorization } = await createUser("user");

    const response = await request(app).get("/shared").set("Authorization", authorization);

    expect(response.status).toBe(200);
  });

  it("returns 403 with an old token after the role is taken away", async () => {
    const { user, authorization } = await createUser("admin");
    user.role = "user";
    await user.save();

    const response = await request(app).get("/admin").set("Authorization", authorization);

    expect(response.status).toBe(403);
  });

  it("returns 401 when authenticate did not run", async () => {
    const response = await request(app).get("/unauthenticated");

    expect(response.status).toBe(401);
  });
});
