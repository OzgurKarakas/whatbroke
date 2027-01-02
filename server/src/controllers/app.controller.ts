import type { RequestHandler } from "express";
import { addApp, listApps } from "../services/app.service.ts";
import type { AddAppInput } from "../validations/app.validation.ts";

export const createApp: RequestHandler<unknown, unknown, AddAppInput> = async (req, res) => {
  const app = await addApp(req.user!.id, req.body.link, req.body.countries);
  res.status(201).json({ app });
};

export const getApps: RequestHandler = async (req, res) => {
  const apps = await listApps(req.user!.id);
  res.json({ apps });
};
