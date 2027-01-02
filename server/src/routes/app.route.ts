import { Router } from "express";
import { createApp, deleteApp, getApps, getApp } from "../controllers/app.controller.ts";
import { authenticate } from "../middlewares/authenticate.ts";
import { validateObjectId } from "../middlewares/validate-object-id.ts";
import { validateBody } from "../middlewares/validate.ts";
import { addAppSchema } from "../validations/app.validation.ts";

export const appRouter = Router();

appRouter.post("/", authenticate, validateBody(addAppSchema), createApp);
appRouter.get("/", authenticate, getApps);
appRouter.delete("/:appId", authenticate, validateObjectId("appId"), deleteApp);
appRouter.get("/:appId", authenticate, validateObjectId("appId"), getApp);
