import { describe, expect, it } from "vitest";
import { parseAppStoreId } from "../src/utils/app-store-link.ts";

describe("parseAppStoreId", () => {
  it.each([
    "https://apps.apple.com/de/app/komoot/id447374873",
    "https://apps.apple.com/de/app/komoot/id447374873?l=en",
    "https://apps.apple.com/de/app/komoot/id447374873/",
    "https://apps.apple.com/app/id447374873",
  ])("extracts the id from %s", (link) => {
    expect(parseAppStoreId(link)).toBe("447374873");
  });

  it.each([
    ["text that is not a link", "komoot"],
    ["an empty string", ""],
    ["a link without an id", "https://apps.apple.com/de/app/komoot"],
    ["an id that is not numeric", "https://apps.apple.com/de/app/komoot/idabc"],
    ["another site", "https://example.com/de/app/komoot/id447374873"],
    ["another site that mentions the host", "https://example.com/apps.apple.com/id447374873"],
    ["a host that only starts the same", "https://apps.apple.com.example.com/app/id447374873"],
  ])("returns null for %s", (_description, link) => {
    expect(parseAppStoreId(link)).toBeNull();
  });
});
