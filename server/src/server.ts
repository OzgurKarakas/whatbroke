import { once } from "node:events";
import { app } from "./app.ts";
import { connectDatabase, disconnectDatabase } from "./config/database.ts";
import { env } from "./config/env.ts";
import { logger } from "./utils/logger.ts";

await connectDatabase();

const server = app.listen(env.PORT, (error) => {
  if (error) throw error;
  logger.info(`Server is running on http://localhost:${env.PORT}`);
});

async function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down`);
  setTimeout(() => process.exit(1), 10_000).unref();

  server.close();
  await once(server, "close");
  await disconnectDatabase();
}

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));
