import { Router } from "express";
import { validateBody } from "../middlewares/validate.ts";
import { loginSchema, registerSchema } from "../validations/auth.validation.ts";
import { login, register } from "../controllers/auth.controller.ts";
import { loginLimiter } from "../middlewares/rate-limit.ts";

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), register);
authRouter.post("/login", loginLimiter, validateBody(loginSchema), login);
