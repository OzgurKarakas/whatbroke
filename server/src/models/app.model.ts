import { model, Schema, type HydratedDocument, type InferSchemaType } from "mongoose";

const collectionStatusSchema = new Schema(
  {
    country: { type: String, required: true, lowercase: true, trim: true },
    lastFetchedAt: { type: Date },
    lastError: { type: String },
  },
  {
    _id: false,
  },
);

const appSchema = new Schema(
  {
    appStoreId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    developer: { type: String, required: true, trim: true },
    iconUrl: { type: String, required: true },
    isDemo: { type: Boolean, default: false, required: true },
    collectionStatus: { type: [collectionStatusSchema], default: [] },
  },
  { timestamps: true },
);

export type App = InferSchemaType<typeof appSchema>;
export type AppDocument = HydratedDocument<App>;

export const AppModel = model("App", appSchema);
