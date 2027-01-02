import createError from "http-errors";
import mongoose from "mongoose";
import { AppModel } from "../models/app.model.ts";
import { TrackedAppModel } from "../models/tracked-app.model.ts";
import { parseAppStoreId } from "../utils/app-store-link.ts";
import { lookupApp } from "./app-store.service.ts";

export async function findInAppStore(link: string, countries: string[]) {
  const appStoreId = parseAppStoreId(link);

  if (!appStoreId) {
    throw createError(400, "Invalid App Store link");
  }

  const results = await Promise.all(countries.map((country) => lookupApp(appStoreId, country)));
  const missingCountries = countries.filter((_country, index) => !results[index]);
  const app = results[0];

  if (!app || missingCountries.length > 0) {
    throw createError(400, `App not found in: ${missingCountries.join(", ")}`);
  }

  return app;
}

export async function addApp(userId: string, link: string, countries: string[]) {
  const appInfo = await findInAppStore(link, countries);

  const app = await AppModel.findOneAndUpdate(
    { appStoreId: appInfo.appStoreId },
    { $setOnInsert: appInfo },
    { upsert: true, returnDocument: "after" },
  );

  try {
    await TrackedAppModel.create({ user: userId, app: app._id, countries });
  } catch (error) {
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      throw createError(409, "App is already in your list");
    }
    throw error;
  }

  return {
    id: app.id,
    name: app.name,
    developer: app.developer,
    iconUrl: app.iconUrl,
    countries,
  };
}
