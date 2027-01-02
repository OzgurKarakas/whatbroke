import { Types } from "mongoose";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.ts";
import { AppModel } from "../src/models/app.model.ts";
import { TrackedAppModel } from "../src/models/tracked-app.model.ts";
import { UserModel } from "../src/models/user.model.ts";
import { lookupApp } from "../src/services/app-store.service.ts";
import { signAccessToken } from "../src/utils/jwt.ts";
import { useDatabase } from "./helpers/database.ts";

vi.mock("../src/services/app-store.service.ts", () => ({ lookupApp: vi.fn() }));

const komoot = {
  appStoreId: "447374873",
  name: "komoot",
  developer: "komoot GmbH",
  iconUrl: "https://example.com/icon.jpg",
};

describe("PATCH /api/apps/:appId", () => {
  useDatabase();

  let userId: string;
  let appId: string;

  beforeEach(async () => {
    vi.mocked(lookupApp).mockImplementation((_id, country) =>
      Promise.resolve(country === "tr" ? null : komoot),
    );
    const user = await UserModel.create({ email: "ada@example.com", password: "kedi1234" });
    const komootApp = await AppModel.create(komoot);
    userId = user.id;
    appId = komootApp.id;
  });

  afterEach(() => {
    vi.mocked(lookupApp).mockReset();
  });

  function trackApp(user: string) {
    return TrackedAppModel.create({ user, app: appId, countries: ["de"] });
  }

  async function getCountries() {
    const trackedApp = await TrackedAppModel.findOne({ app: appId }).orFail();
    return trackedApp.toObject().countries;
  }

  async function patchApp(id: string, body: object) {
    const token = await signAccessToken(userId);
    return request(app).patch(`/api/apps/${id}`).set("Authorization", `Bearer ${token}`).send(body);
  }

  it("replaces the countries", async () => {
    await trackApp(userId);

    const response = await patchApp(appId, { countries: ["us", "fr"] });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ app: { id: appId, countries: ["us", "fr"] } });
    expect(await getCountries()).toEqual(["us", "fr"]);
  });

  it("drops repeated countries", async () => {
    await trackApp(userId);

    await patchApp(appId, { countries: ["us", "US", "fr"] });

    expect(await getCountries()).toEqual(["us", "fr"]);
  });

  it("keeps the old countries when the app is missing in a new one", async () => {
    await trackApp(userId);

    const response = await patchApp(appId, { countries: ["de", "tr"] });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { message: "App not found in: tr" } });
    expect(await getCountries()).toEqual(["de"]);
  });

  it("does not change another user's countries", async () => {
    await trackApp(new Types.ObjectId().toString());

    const response = await patchApp(appId, { countries: ["us"] });

    expect(response.status).toBe(404);
    expect(await getCountries()).toEqual(["de"]);
  });

  it("returns 400 without countries", async () => {
    await trackApp(userId);

    const response = await patchApp(appId, { countries: [] });

    expect(response.status).toBe(400);
  });

  it("returns 400 for an invalid id", async () => {
    const response = await patchApp("abc", { countries: ["de"] });

    expect(response.status).toBe(400);
  });

  it("returns 401 without a token", async () => {
    const response = await request(app)
      .patch(`/api/apps/${appId}`)
      .send({ countries: ["de"] });

    expect(response.status).toBe(401);
  });
});
