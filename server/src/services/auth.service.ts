import createError from "http-errors";
import mongoose from "mongoose";
import { UserModel, type UserDocument } from "../models/user.model.ts";
import type { RegisterInput } from "../validations/auth.validation.ts";

function toPublicUser(user: UserDocument) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: RegisterInput) {
  try {
    const user = await UserModel.create(input);
    return toPublicUser(user);
  } catch (error) {
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      throw createError(409, "Email is already registered");
    }
    throw error;
  }
}
