import { beforeAll, describe, expect, it } from "vitest";
import { AppModel } from "../src/models/app.model.ts";
import { useDatabase } from "./helpers/database.ts";

const strava = {
  appStoreId: "426826309",
  name: "Strava",
  developer: "Strava, Inc.",
  iconUrl: "https://example.com/strava.png",
};

describe("App model", () => {
  useDatabase();

  beforeAll(async () => {
    await AppModel.init();
  });

  it("applies defaults and timestamps", async () => {
    const app = await AppModel.create(strava);

    expect(app.isDemo).toBe(false);
    expect(app.collectionStatus).toHaveLength(0);
    expect(app.get("createdAt")).toBeInstanceOf(Date);
    expect(app.get("updatedAt")).toBeInstanceOf(Date);
  });

  it("rejects a duplicate App Store id", async () => {
    await AppModel.create(strava);

    await expect(AppModel.create(strava)).rejects.toMatchObject({ code: 11000 });
  });

  it("stores collection status per country without an _id", async () => {
    const app = await AppModel.create({
      ...strava,
      collectionStatus: [{ country: " US " }],
    });

    expect(app.toObject().collectionStatus).toEqual([{ country: "us" }]);
  });

  it("rejects a collection status without a country", async () => {
    await expect(
      AppModel.create({ ...strava, collectionStatus: [{ lastError: "timeout" }] }),
    ).rejects.toMatchObject({ name: "ValidationError" });
  });
});
