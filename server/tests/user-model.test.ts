import argon2 from "argon2";
import { beforeAll, describe, expect, it } from "vitest";
import { UserModel } from "../src/models/user.model.ts";
import { useDatabase } from "./helpers/database.ts";

const credentials = { email: "ada@example.com", password: "kedi1234" };

describe("User model", () => {
  useDatabase();

  beforeAll(async () => {
    await UserModel.init();
  });

  it("hashes the password before saving", async () => {
    const user = await UserModel.create(credentials);

    expect(user.password).not.toBe(credentials.password);
    expect(await argon2.verify(user.password, credentials.password)).toBe(true);
  });

  it("does not hash the password again when another field changes", async () => {
    const user = await UserModel.create(credentials);
    const originalHash = user.password;

    user.role = "admin";
    await user.save();

    expect(user.password).toBe(originalHash);
  });

  it("rejects a duplicate email", async () => {
    await UserModel.create(credentials);

    await expect(
      UserModel.create({ ...credentials, email: " ADA@Example.com " }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("leaves the password out of query results", async () => {
    await UserModel.create(credentials);

    const user = await UserModel.findOne({ email: credentials.email });

    expect(user?.email).toBe(credentials.email);
    expect(user?.password).toBeUndefined();
  });
});
