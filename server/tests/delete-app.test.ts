import { Types } from "mongoose";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { AppModel } from "../src/models/app.model.ts";
import { TrackedAppModel } from "../src/models/tracked-app.model.ts";
import { UserModel } from "../src/models/user.model.ts";
import { signAccessToken } from "../src/utils/jwt.ts";
import { useDatabase } from "./helpers/database.ts";

describe("DELETE /api/apps/:appId", () => {
  useDatabase();

  let adaId: string;
  let alanId: string;
  let appId: string;

  beforeEach(async () => {
    const ada = await UserModel.create({ email: "ada@example.com", password: "kedi1234" });
    const alan = await UserModel.create({ email: "alan@example.com", password: "kedi1234" });
    const komoot = await AppModel.create({
      appStoreId: "447374873",
      name: "komoot",
      developer: "komoot GmbH",
      iconUrl: "https://example.com/icon.jpg",
    });
    adaId = ada.id;
    alanId = alan.id;
    appId = komoot.id;
    await TrackedAppModel.create({ user: alanId, app: appId, countries: ["us"] });
  });

  async function deleteApp(id: string) {
    const token = await signAccessToken(adaId);
    return request(app).delete(`/api/apps/${id}`).set("Authorization", `Bearer ${token}`);
  }

  it("removes the app only from the logged in user's list", async () => {
    await TrackedAppModel.create({ user: adaId, app: appId, countries: ["de"] });

    const response = await deleteApp(appId);

    expect(response.status).toBe(204);
    expect(await TrackedAppModel.countDocuments({ user: adaId })).toBe(0);
    expect(await TrackedAppModel.countDocuments({ user: alanId })).toBe(1);
    expect(await AppModel.countDocuments()).toBe(1);
  });

  it("returns 404 when only another user has the app", async () => {
    const response = await deleteApp(appId);

    expect(response.status).toBe(404);
    expect(await TrackedAppModel.countDocuments({ user: alanId })).toBe(1);
  });

  it("returns 404 for an app that does not exist", async () => {
    const response = await deleteApp(new Types.ObjectId().toString());

    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid id", async () => {
    const response = await deleteApp("abc");

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { message: "Invalid appId" } });
  });

  it("returns 401 without a token", async () => {
    const response = await request(app).delete(`/api/apps/${appId}`);

    expect(response.status).toBe(401);
  });
});
