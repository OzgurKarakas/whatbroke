import { randomUUID } from "node:crypto";
import { inject } from "vitest";

const uri = new URL(inject("mongoUri"));
uri.pathname = `/test-${randomUUID()}`;

process.env.MONGODB_URI = uri.href;
