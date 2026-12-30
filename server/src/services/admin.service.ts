import { UserModel } from "../models/user.model.ts";
import type { RegisterInput } from "../validations/auth.validation.ts";

export async function seedAdmin({ email, password }: RegisterInput) {
  const existingUser = await UserModel.findOne({ email });

  if (existingUser?.role === "admin") {
    return { created: false };
  }

  if (existingUser) {
    throw new Error(`${email} already belongs to a regular user`);
  }

  await UserModel.create({ email, password, role: "admin" });
  return { created: true };
}
