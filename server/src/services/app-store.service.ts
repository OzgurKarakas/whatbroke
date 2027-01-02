import createError from "http-errors";
import z from "zod";

const LOOKUP_URL = "https://itunes.apple.com/lookup";
const TIMEOUT_MS = 10_000;

const lookupResponseSchema = z.object({
  results: z.array(
    z.discriminatedUnion("wrapperType", [
      z.object({
        wrapperType: z.literal("software"),
        trackName: z.string(),
        sellerName: z.string(),
        artworkUrl512: z.url(),
      }),
      z.object({ wrapperType: z.literal("artist") }),
    ]),
  ),
});

async function fetchJson(url: URL): Promise<unknown> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });

    if (!response.ok) {
      throw new Error(`App Store responded with ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    throw createError(502, "App Store request failed", { expose: true, cause: error });
  }
}

export async function lookupApp(appStoreId: string, country: string) {
  const url = new URL(LOOKUP_URL);
  url.searchParams.set("id", appStoreId);
  url.searchParams.set("country", country);

  const parsed = lookupResponseSchema.safeParse(await fetchJson(url));

  if (!parsed.success) {
    throw createError(502, "Unexpected App Store response", { expose: true });
  }

  const app = parsed.data.results[0];

  if (app?.wrapperType !== "software") {
    return null;
  }

  return {
    appStoreId,
    name: app.trackName,
    developer: app.sellerName,
    iconUrl: app.artworkUrl512,
  };
}
