import { afterEach, describe, expect, it, vi } from "vitest";
import { lookupApp } from "../src/services/app-store.service.ts";

const software = {
  wrapperType: "software",
  trackName: "komoot - Wandern und Radfahren",
  sellerName: "komoot GmbH",
  artworkUrl512: "https://example.com/icon.jpg",
  bundleId: "de.komoot.berlinbikeapp",
};

function mockFetch(response: Response) {
  return vi.spyOn(globalThis, "fetch").mockResolvedValue(response);
}

describe("lookupApp", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks Apple for the given app and country", async () => {
    const fetchMock = mockFetch(Response.json({ results: [software] }));

    await lookupApp("447374873", "de");

    const url = fetchMock.mock.calls[0]?.[0] as URL;
    expect(url.href).toBe("https://itunes.apple.com/lookup?id=447374873&country=de");
  });

  it("returns the app with our field names", async () => {
    mockFetch(Response.json({ results: [software] }));

    expect(await lookupApp("447374873", "de")).toEqual({
      appStoreId: "447374873",
      name: "komoot - Wandern und Radfahren",
      developer: "komoot GmbH",
      iconUrl: "https://example.com/icon.jpg",
    });
  });

  it.each([
    ["the app is not in that country", []],
    ["the id belongs to a developer", [{ wrapperType: "artist", artistName: "komoot GmbH" }]],
  ])("returns null when %s", async (_description, results) => {
    mockFetch(Response.json({ results }));

    expect(await lookupApp("447374873", "de")).toBeNull();
  });

  it.each([
    ["an error status", () => new Response("Bad request", { status: 400 })],
    ["a body that is not JSON", () => new Response("<html></html>")],
  ])("throws 502 for %s", async (_description, createResponse) => {
    mockFetch(createResponse());

    await expect(lookupApp("447374873", "de")).rejects.toMatchObject({
      status: 502,
      expose: true,
      message: "App Store request failed",
    });
  });

  it("throws 502 when a required field is missing", async () => {
    mockFetch(Response.json({ results: [{ wrapperType: "software" }] }));

    await expect(lookupApp("447374873", "de")).rejects.toMatchObject({
      status: 502,
      expose: true,
      message: "Unexpected App Store response",
    });
  });

  it("throws 502 and keeps the cause when the connection fails", async () => {
    const cause = new TypeError("fetch failed");
    vi.spyOn(globalThis, "fetch").mockRejectedValue(cause);

    await expect(lookupApp("447374873", "de")).rejects.toMatchObject({ status: 502, cause });
  });

  it("gives up after 10 seconds without an answer", async () => {
    const controller = new AbortController();
    const timeoutMock = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
    vi.spyOn(globalThis, "fetch").mockImplementation(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Timed out", "TimeoutError"));
          });
        }),
    );

    const result = lookupApp("447374873", "de");
    controller.abort();

    await expect(result).rejects.toMatchObject({ status: 502, cause: { name: "TimeoutError" } });
    expect(timeoutMock).toHaveBeenCalledWith(10_000);
  });
});
