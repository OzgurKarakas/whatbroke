import z from "zod";
import { MAX_COUNTRIES } from "../models/tracked-app.model.ts";

const countrySchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z]{2}$/, "Country must be a two-letter code");

export const addAppSchema = z.object({
  link: z.string().trim().min(1),
  countries: z.array(countrySchema).min(1).max(MAX_COUNTRIES),
});

export type AddAppInput = z.infer<typeof addAppSchema>;
