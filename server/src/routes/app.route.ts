import { Router } from "express";
import { createApp } from "../controllers/app.controller.ts";
import { authenticate } from "../middlewares/authenticate.ts";
import { validateBody } from "../middlewares/validate.ts";
import { addAppSchema } from "../validations/app.validation.ts";

export const appRouter = Router();

appRouter.post("/", authenticate, validateBody(addAppSchema), createApp);
