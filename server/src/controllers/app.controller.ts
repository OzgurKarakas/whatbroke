import type { RequestHandler } from "express";
import { addApp } from "../services/app.service.ts";
import type { AddAppInput } from "../validations/app.validation.ts";

export const createApp: RequestHandler<unknown, unknown, AddAppInput> = async (req, res) => {
  const app = await addApp(req.user!.id, req.body.link, req.body.countries);
  res.status(201).json({ app });
};
