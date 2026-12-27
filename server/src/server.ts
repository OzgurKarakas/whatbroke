import { app } from "./app.ts";
import { env } from "./config/env.ts";
import { logger } from "./utils/logger.ts";

app.listen(env.PORT, (error) => {
  if (error) throw error;
  logger.info(`Server is running on http://localhost:${env.PORT}`);
});
