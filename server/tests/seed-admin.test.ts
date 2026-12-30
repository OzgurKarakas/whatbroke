import argon2 from "argon2";
import { describe, expect, it } from "vitest";
import { UserModel } from "../src/models/user.model.ts";
import { seedAdmin } from "../src/services/admin.service.ts";
import { useDatabase } from "./helpers/database.ts";

const credentials = { email: "admin@example.com", password: "kedi1234" };

describe("seedAdmin", () => {
  useDatabase();

  it("creates an admin with a hashed password", async () => {
    const result = await seedAdmin(credentials);

    const admin = await UserModel.findOne({ email: credentials.email }).select("+password");
    expect(result).toEqual({ created: true });
    expect(admin?.role).toBe("admin");
    expect(await argon2.verify(admin!.password, credentials.password)).toBe(true);
  });

  it("changes nothing when it runs again", async () => {
    await seedAdmin(credentials);

    const result = await seedAdmin({ ...credentials, password: "another-password" });

    const admins = await UserModel.find().select("+password");
    expect(result).toEqual({ created: false });
    expect(admins).toHaveLength(1);
    expect(await argon2.verify(admins[0]!.password, credentials.password)).toBe(true);
  });

  it("does not promote a regular user with the same email", async () => {
    await UserModel.create(credentials);

    await expect(seedAdmin(credentials)).rejects.toThrow("regular user");

    const user = await UserModel.findOne({ email: credentials.email });
    expect(user?.role).toBe("user");
  });
});
