import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/setup/mongodb.ts"],
    setupFiles: ["tests/setup/env.ts"],
    env: {
      NODE_ENV: "test",
      JWT_ACCESS_SECRET: "test-secret-that-is-at-least-32-characters",
    },
    hookTimeout: 30_000,
  },
});
