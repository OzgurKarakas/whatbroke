import type { RequestHandler } from "express";
import { addApp, listApps, removeApp, findApp } from "../services/app.service.ts";
import type { AddAppInput } from "../validations/app.validation.ts";

export const createApp: RequestHandler<unknown, unknown, AddAppInput> = async (req, res) => {
  const app = await addApp(req.user!.id, req.body.link, req.body.countries);
  res.status(201).json({ app });
};

export const getApps: RequestHandler = async (req, res) => {
  const apps = await listApps(req.user!.id);
  res.json({ apps });
};

export const deleteApp: RequestHandler<{ appId: string }> = async (req, res) => {
  await removeApp(req.user!.id, req.params.appId);
  res.status(204).end();
};

export const getApp: RequestHandler<{ appId: string }> = async (req, res) => {
  const app = await findApp(req.user!.id, req.params.appId);
  res.json({ app });
};
