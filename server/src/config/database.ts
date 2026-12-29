import mongoose from "mongoose";
import { logger } from "../utils/logger.ts";
import { env } from "./env.ts";

export async function connectDatabase() {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  logger.info("Connected to MongoDB");
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  logger.info("Disconnected from MongoDB");
}
