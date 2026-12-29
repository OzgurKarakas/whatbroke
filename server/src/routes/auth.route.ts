import { Router } from "express";
import { validateBody } from "../middlewares/validate.ts";
import { loginSchema, registerSchema } from "../validations/auth.validation.ts";
import { login, register, me, refresh, logout } from "../controllers/auth.controller.ts";
import { loginLimiter } from "../middlewares/rate-limit.ts";
import { authenticate } from "../middlewares/authenticate.ts";

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), register);
authRouter.post("/login", loginLimiter, validateBody(loginSchema), login);
authRouter.get("/me", authenticate, me);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
