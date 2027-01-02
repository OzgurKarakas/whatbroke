import { Types } from "mongoose";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppModel } from "../src/models/app.model.ts";
import { TrackedAppModel } from "../src/models/tracked-app.model.ts";
import { lookupApp } from "../src/services/app-store.service.ts";
import { addApp } from "../src/services/app.service.ts";
import { useDatabase } from "./helpers/database.ts";

vi.mock("../src/services/app-store.service.ts", () => ({ lookupApp: vi.fn() }));

const link = "https://apps.apple.com/de/app/komoot/id447374873";
const komoot = {
  appStoreId: "447374873",
  name: "komoot - Wandern und Radfahren",
  developer: "komoot GmbH",
  iconUrl: "https://example.com/icon.jpg",
};

function createUserId() {
  return new Types.ObjectId().toString();
}

describe("addApp", () => {
  useDatabase();

  beforeAll(async () => {
    await Promise.all([AppModel.init(), TrackedAppModel.init()]);
  });

  beforeEach(() => {
    vi.mocked(lookupApp).mockResolvedValue(komoot);
  });

  afterEach(() => {
    vi.mocked(lookupApp).mockReset();
  });

  it("saves the app and adds it to the user's list", async () => {
    const userId = createUserId();

    const result = await addApp(userId, link, ["de", "us"]);

    const app = await AppModel.findOne({ appStoreId: "447374873" }).orFail();
    const trackedApp = await TrackedAppModel.findOne({ user: userId }).orFail();
    expect(app).toMatchObject({ ...komoot, isDemo: false });
    expect(trackedApp.app.toString()).toBe(app.id);
    expect(trackedApp.toObject().countries).toEqual(["de", "us"]);
    expect(result).toEqual({
      id: app.id,
      name: komoot.name,
      developer: komoot.developer,
      iconUrl: komoot.iconUrl,
      countries: ["de", "us"],
    });
  });

  it("shares one app between users and keeps its first name", async () => {
    await addApp(createUserId(), link, ["de"]);
    vi.mocked(lookupApp).mockResolvedValue({ ...komoot, name: "komoot - hike, bike & run" });

    const result = await addApp(createUserId(), link, ["us"]);

    expect(result.name).toBe(komoot.name);
    expect(await AppModel.countDocuments()).toBe(1);
    expect(await TrackedAppModel.countDocuments()).toBe(2);
  });

  it("creates one app when users add it at the same time", async () => {
    await Promise.all([1, 2, 3, 4, 5].map(() => addApp(createUserId(), link, ["de"])));

    expect(await AppModel.countDocuments()).toBe(1);
    expect(await TrackedAppModel.countDocuments()).toBe(5);
  });

  it("throws 409 when the user already has the app", async () => {
    const userId = createUserId();
    await addApp(userId, link, ["de"]);

    await expect(addApp(userId, link, ["us"])).rejects.toMatchObject({ status: 409 });
    expect(await TrackedAppModel.countDocuments()).toBe(1);
  });

  it("throws 400 for an invalid link without asking Apple", async () => {
    await expect(addApp(createUserId(), "komoot", ["de"])).rejects.toMatchObject({
      status: 400,
      message: "Invalid App Store link",
    });
    expect(lookupApp).not.toHaveBeenCalled();
  });

  it("names the missing countries and saves nothing", async () => {
    vi.mocked(lookupApp).mockImplementation((_id, country) =>
      Promise.resolve(country === "de" ? komoot : null),
    );

    await expect(addApp(createUserId(), link, ["de", "us", "tr"])).rejects.toMatchObject({
      status: 400,
      message: "App not found in: us, tr",
    });
    expect(await AppModel.countDocuments()).toBe(0);
    expect(await TrackedAppModel.countDocuments()).toBe(0);
  });
});
