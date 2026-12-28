import { app } from "./app.ts";
import { connectDatabase } from "./config/database.ts";
import { env } from "./config/env.ts";
import { logger } from "./utils/logger.ts";

await connectDatabase();

app.listen(env.PORT, (error) => {
  if (error) throw error;
  logger.info(`Server is running on http://localhost:${env.PORT}`);
});
