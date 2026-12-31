import { model, Schema, type HydratedDocument, type InferSchemaType } from "mongoose";

export const MAX_COUNTRIES = 5;

const trackedAppSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    app: { type: Schema.Types.ObjectId, ref: "App", required: true },
    countries: {
      type: [{ type: String, required: true, trim: true, lowercase: true }],
      validate: {
        validator: (countries: string[]) =>
          countries.length >= 1 && countries.length <= MAX_COUNTRIES,
        message: `countries must contain between 1 and ${MAX_COUNTRIES} items`,
      },
    },
  },
  { timestamps: true },
);

trackedAppSchema.index({ user: 1, app: 1 }, { unique: true });

export type TrackedApp = InferSchemaType<typeof trackedAppSchema>;
export type TrackedAppDocument = HydratedDocument<TrackedApp>;

export const TrackedAppModel = model("TrackedApp", trackedAppSchema);
