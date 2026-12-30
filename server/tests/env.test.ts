import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("env", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(process, "exit").mockImplementation((code) => {
      throw new Error(`process.exit(${code})`);
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("converts PORT to a number", async () => {
    vi.stubEnv("PORT", "4000");

    const { env } = await import("../src/config/env.ts");

    expect(env.PORT).toBe(4000);
  });

  it("uses the default PORT when it is missing", async () => {
    vi.stubEnv("PORT", undefined);

    const { env } = await import("../src/config/env.ts");

    expect(env.PORT).toBe(3000);
  });

  it.each([
    ["MONGODB_URI", undefined],
    ["MONGODB_URI", "http://localhost:27017"],
    ["PORT", "abc"],
    ["JWT_ACCESS_SECRET", undefined],
    ["JWT_ACCESS_SECRET", "too-short"],
  ])("exits when %s is %s", async (name, value) => {
    vi.stubEnv(name, value);

    await expect(import("../src/config/env.ts")).rejects.toThrow("process.exit(1)");
  });
});
