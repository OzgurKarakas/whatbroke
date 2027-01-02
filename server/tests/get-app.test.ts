import { Types } from "mongoose";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { AppModel } from "../src/models/app.model.ts";
import { TrackedAppModel } from "../src/models/tracked-app.model.ts";
import { UserModel } from "../src/models/user.model.ts";
import { signAccessToken } from "../src/utils/jwt.ts";
import { useDatabase } from "./helpers/database.ts";

const komoot = {
  appStoreId: "447374873",
  name: "komoot",
  developer: "komoot GmbH",
  iconUrl: "https://example.com/icon.jpg",
};

const demo = {
  ...komoot,
  isDemo: true,
  collectionStatus: [{ country: "de" }, { country: "us" }],
};

describe("GET /api/apps/:appId", () => {
  useDatabase();

  let userId: string;

  beforeEach(async () => {
    const user = await UserModel.create({ email: "ada@example.com", password: "kedi1234" });
    userId = user.id;
  });

  async function getApp(id: string) {
    const token = await signAccessToken(userId);
    return request(app).get(`/api/apps/${id}`).set("Authorization", `Bearer ${token}`);
  }

  it("returns an app from the user's list", async () => {
    const { id } = await AppModel.create(komoot);
    await TrackedAppModel.create({ user: userId, app: id, countries: ["tr"] });

    const response = await getApp(id);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      app: {
        id,
        name: komoot.name,
        developer: komoot.developer,
        iconUrl: komoot.iconUrl,
        countries: ["tr"],
      },
    });
  });

  it("lets everyone open a demo app with its collected countries", async () => {
    const { id } = await AppModel.create(demo);

    const response = await getApp(id);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ app: { id, countries: ["de", "us"] } });
  });

  it("uses the user's own countries when a demo app is in their list", async () => {
    const { id } = await AppModel.create(demo);
    await TrackedAppModel.create({ user: userId, app: id, countries: ["tr"] });

    const response = await getApp(id);

    expect(response.body).toMatchObject({ app: { countries: ["tr"] } });
  });

  it("returns 404 when only another user has the app", async () => {
    const { id } = await AppModel.create(komoot);
    await TrackedAppModel.create({ user: new Types.ObjectId(), app: id, countries: ["de"] });

    const response = await getApp(id);

    expect(response.status).toBe(404);
  });

  it("returns 404 for an app that does not exist", async () => {
    const response = await getApp(new Types.ObjectId().toString());

    expect(response.status).toBe(404);
  });

  it("returns 400 for an invalid id", async () => {
    const response = await getApp("abc");

    expect(response.status).toBe(400);
  });

  it("returns 401 without a token", async () => {
    const response = await request(app).get(`/api/apps/${new Types.ObjectId().toString()}`);

    expect(response.status).toBe(401);
  });
});
