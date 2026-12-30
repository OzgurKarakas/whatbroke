import { jwtVerify } from "jose";
import { describe, expect, it } from "vitest";
import { env } from "../src/config/env.ts";
import { signAccessToken } from "../src/utils/jwt.ts";

const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

describe("signAccessToken", () => {
  it("signs a token that holds only the user id and expires in 15 minutes", async () => {
    const token = await signAccessToken("user-1");

    const { payload } = await jwtVerify(token, secret);

    expect(payload).toEqual({
      sub: "user-1",
      iat: expect.any(Number) as number,
      exp: payload.iat! + 15 * 60,
    });
  });

  it("cannot be verified with another secret", async () => {
    const token = await signAccessToken("user-1");
    const otherSecret = new TextEncoder().encode("another-secret-that-is-32-characters-long");

    await expect(jwtVerify(token, otherSecret)).rejects.toThrow("signature verification failed");
  });
});
