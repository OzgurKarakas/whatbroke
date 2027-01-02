import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.ts";
import { AppModel } from "../src/models/app.model.ts";
import { TrackedAppModel } from "../src/models/tracked-app.model.ts";
import { UserModel } from "../src/models/user.model.ts";
import { signAccessToken } from "../src/utils/jwt.ts";
import { useDatabase } from "./helpers/database.ts";

function createUser(email: string) {
  return UserModel.create({ email, password: "kedi1234" });
}

function createApp(appStoreId: string, name: string) {
  return AppModel.create({
    appStoreId,
    name,
    developer: `${name} GmbH`,
    iconUrl: `https://example.com/${appStoreId}.jpg`,
  });
}

async function getApps(userId: string) {
  const token = await signAccessToken(userId);
  return request(app).get("/api/apps").set("Authorization", `Bearer ${token}`);
}

describe("GET /api/apps", () => {
  useDatabase();

  it("lists the user's own apps, newest first", async () => {
    const ada = await createUser("ada@example.com");
    const alan = await createUser("alan@example.com");
    const komoot = await createApp("1", "komoot");
    const strava = await createApp("2", "Strava");
    await TrackedAppModel.create([
      {
        user: ada._id,
        app: komoot._id,
        countries: ["de", "us"],
        createdAt: new Date("2026-01-01"),
      },
      { user: ada._id, app: strava._id, countries: ["us"], createdAt: new Date("2026-01-02") },
      { user: alan._id, app: komoot._id, countries: ["tr"], createdAt: new Date("2026-01-03") },
    ]);

    const response = await getApps(ada.id);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      apps: [
        {
          id: strava.id,
          name: "Strava",
          developer: "Strava GmbH",
          iconUrl: "https://example.com/2.jpg",
          countries: ["us"],
        },
        {
          id: komoot.id,
          name: "komoot",
          developer: "komoot GmbH",
          iconUrl: "https://example.com/1.jpg",
          countries: ["de", "us"],
        },
      ],
    });
  });

  it("returns an empty list for a user without apps", async () => {
    const ada = await createUser("ada@example.com");

    const response = await getApps(ada.id);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ apps: [] });
  });

  it("returns 401 without a token", async () => {
    const response = await request(app).get("/api/apps");

    expect(response.status).toBe(401);
  });
});
