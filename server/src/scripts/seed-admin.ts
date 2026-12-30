import { connectDatabase, disconnectDatabase } from "../config/database.ts";
import { seedAdmin } from "../services/admin.service.ts";
import { logger } from "../utils/logger.ts";
import { registerSchema } from "../validations/auth.validation.ts";

const credentials = registerSchema.parse({
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
});

await connectDatabase();

try {
  const { created } = await seedAdmin(credentials);
  logger.info(created ? "Admin created" : "Admin already exists");
} finally {
  await disconnectDatabase();
}
