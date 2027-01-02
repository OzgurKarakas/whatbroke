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

const link = "https://apps.apple.com/de/app/komoot/id447374873";
const komoot = {
  appStoreId: "447374873",
  name: "komoot - Wandern und Radfahren",
  developer: "komoot GmbH",
  iconUrl: "https://example.com/icon.jpg",
};

describe("POST /api/apps", () => {
  useDatabase();

  let userId: string;
  let token: string;

  beforeEach(async () => {
    await Promise.all([AppModel.init(), TrackedAppModel.init()]);
    vi.mocked(lookupApp).mockResolvedValue(komoot);
    const user = await UserModel.create({ email: "ada@example.com", password: "kedi1234" });
    userId = user.id;
    token = await signAccessToken(userId);
  });

  afterEach(() => {
    vi.mocked(lookupApp).mockReset();
  });

  function postApp(body: object) {
    return request(app).post("/api/apps").set("Authorization", `Bearer ${token}`).send(body);
  }

  it("adds the app to the logged in user's list", async () => {
    const response = await postApp({ link, countries: [" DE ", "us"] });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      app: {
        id: expect.any(String) as string,
        name: komoot.name,
        developer: komoot.developer,
        iconUrl: komoot.iconUrl,
        countries: ["de", "us"],
      },
    });
    expect(await TrackedAppModel.countDocuments({ user: userId })).toBe(1);
  });

  it("returns 401 without a token", async () => {
    const response = await request(app)
      .post("/api/apps")
      .send({ link, countries: ["de"] });

    expect(response.status).toBe(401);
    expect(lookupApp).not.toHaveBeenCalled();
  });

  it.each([
    ["no link", { countries: ["de"] }, "link"],
    ["no countries", { link, countries: [] }, "countries"],
    ["too many countries", { link, countries: ["de", "us", "tr", "fr", "it", "es"] }, "countries"],
    ["a country that is not a code", { link, countries: ["almanya"] }, "countries.0"],
  ])("returns 400 for %s", async (_description, body, field) => {
    const response = await postApp(body);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { details: [{ field }] } });
  });

  it("returns 409 when the app is already in the list", async () => {
    await postApp({ link, countries: ["de"] });

    const response = await postApp({ link, countries: ["us"] });

    expect(response.status).toBe(409);
  });
});
