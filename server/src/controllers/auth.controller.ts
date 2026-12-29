import type { RequestHandler } from "express";
import { registerUser } from "../services/auth.service.ts";
import type { RegisterInput } from "../validations/auth.validation.ts";

export const register: RequestHandler<unknown, unknown, RegisterInput> = async (req, res) => {
  const user = await registerUser(req.body);
  res.status(201).json({ user });
};
