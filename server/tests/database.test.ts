import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import { useDatabase } from "./helpers/database.ts";

describe("database", () => {
  useDatabase();

  it("saves both writes when a transaction succeeds", async () => {
    const items = mongoose.connection.collection("items");

    await mongoose.connection.transaction(async (session) => {
      await items.insertOne({ name: "first" }, { session });
      await items.insertOne({ name: "second" }, { session });
    });

    expect(await items.countDocuments()).toBe(2);
  });

  it("saves nothing when a transaction fails", async () => {
    const items = mongoose.connection.collection("items");

    const transaction = mongoose.connection.transaction(async (session) => {
      await items.insertOne({ name: "first" }, { session });
      throw new Error("second write failed");
    });

    await expect(transaction).rejects.toThrow("second write failed");
    expect(await items.countDocuments()).toBe(0);
  });
});
