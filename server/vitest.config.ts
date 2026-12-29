import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/setup/mongodb.ts"],
    setupFiles: ["tests/setup/env.ts"],
    env: { NODE_ENV: "test" },
    hookTimeout: 30_000,
  },
});
