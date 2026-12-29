import { Router } from "express";
import { validateBody } from "../middlewares/validate.ts";
import { registerSchema } from "../validations/auth.validation.ts";
import { register } from "../controllers/auth.controller.ts";

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), register);
