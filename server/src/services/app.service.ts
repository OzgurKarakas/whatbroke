import createError from "http-errors";
import mongoose from "mongoose";
import { AppModel, type AppDocument } from "../models/app.model.ts";
import { TrackedAppModel } from "../models/tracked-app.model.ts";
import { parseAppStoreId } from "../utils/app-store-link.ts";
import { lookupApp } from "./app-store.service.ts";

function toPublicApp(app: AppDocument, countries: string[]) {
  return {
    id: app.id,
    name: app.name,
    developer: app.developer,
    iconUrl: app.iconUrl,
    countries,
  };
}

async function lookupInCountries(appStoreId: string, countries: string[]) {
  const results = await Promise.all(countries.map((country) => lookupApp(appStoreId, country)));
  const missingCountries = countries.filter((_country, index) => !results[index]);
  const app = results[0];

  if (!app || missingCountries.length > 0) {
    throw createError(400, `App not found in: ${missingCountries.join(", ")}`);
  }

  return app;
}

export async function findInAppStore(link: string, countries: string[]) {
  const appStoreId = parseAppStoreId(link);

  if (!appStoreId) {
    throw createError(400, "Invalid App Store link");
  }

  return lookupInCountries(appStoreId, countries);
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

  return toPublicApp(app, countries);
}

export async function listApps(userId: string) {
  const trackedApps = await TrackedAppModel.find({ user: userId })
    .sort({ createdAt: -1 })
    .populate<{ app: AppDocument }>("app");

  return trackedApps.map((trackedApp) => toPublicApp(trackedApp.app, trackedApp.countries));
}

export async function removeApp(userId: string, appId: string) {
  const trackedApp = await TrackedAppModel.findOneAndDelete({ user: userId, app: appId });
  if (!trackedApp) {
    throw createError(404, "App is not in your list");
  }
}

export async function findApp(userId: string, appId: string) {
  const app = await AppModel.findById(appId);
  const trackedApp = await TrackedAppModel.findOne({ user: userId, app: appId });

  if (!app || (!trackedApp && !app.isDemo)) {
    throw createError(404, "App not found");
  }
  const countries = trackedApp?.countries ?? app.collectionStatus.map((status) => status.country);
  return toPublicApp(app, countries);
}

export async function updateCountries(userId: string, appId: string, countries: string[]) {
  const trackedApp = await TrackedAppModel.findOne({ user: userId, app: appId }).populate<{
    app: AppDocument;
  }>("app");

  if (!trackedApp) {
    throw createError(404, "App is not in your list");
  }

  await lookupInCountries(trackedApp.app.appStoreId, countries);

  trackedApp.countries = countries;
  await trackedApp.save();

  return toPublicApp(trackedApp.app, countries);
}
