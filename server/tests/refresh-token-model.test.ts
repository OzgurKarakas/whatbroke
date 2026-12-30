import { describe, expect, it } from "vitest";
import { RefreshTokenModel } from "../src/models/refresh-token.model.ts";
import { useDatabase } from "./helpers/database.ts";

describe("RefreshToken model", () => {
  useDatabase();

  it("creates unique and TTL indexes", async () => {
    await RefreshTokenModel.init();

    const indexes = await RefreshTokenModel.collection.indexes();

    expect(indexes).toContainEqual(
      expect.objectContaining({ key: { tokenHash: 1 }, unique: true }),
    );
    expect(indexes).toContainEqual(
      expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }),
    );
  });
});
