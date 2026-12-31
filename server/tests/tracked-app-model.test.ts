import { Types } from "mongoose";
import { beforeAll, describe, expect, it } from "vitest";
import { MAX_COUNTRIES, TrackedAppModel } from "../src/models/tracked-app.model.ts";
import { useDatabase } from "./helpers/database.ts";

const user = new Types.ObjectId();
const app = new Types.ObjectId();

describe("TrackedApp model", () => {
  useDatabase();

  beforeAll(async () => {
    await TrackedAppModel.init();
  });

  it("normalizes country codes", async () => {
    const trackedApp = await TrackedAppModel.create({ user, app, countries: [" DE ", "us"] });

    expect(trackedApp.toObject().countries).toEqual(["de", "us"]);
  });

  it("rejects the same app twice for one user", async () => {
    await TrackedAppModel.create({ user, app, countries: ["de"] });

    await expect(TrackedAppModel.create({ user, app, countries: ["us"] })).rejects.toMatchObject({
      code: 11000,
    });
  });

  it("allows different users and different apps", async () => {
    await TrackedAppModel.create({ user, app, countries: ["de"] });
    await TrackedAppModel.create({ user, app: new Types.ObjectId(), countries: ["de"] });
    await TrackedAppModel.create({ user: new Types.ObjectId(), app, countries: ["de"] });

    expect(await TrackedAppModel.countDocuments()).toBe(3);
  });

  it.each([
    ["no countries", []],
    ["too many countries", Array.from({ length: MAX_COUNTRIES + 1 }, () => "de")],
  ])("rejects %s", async (_name, countries) => {
    await expect(TrackedAppModel.create({ user, app, countries })).rejects.toThrow(
      `countries must contain between 1 and ${MAX_COUNTRIES} items`,
    );
  });
});
