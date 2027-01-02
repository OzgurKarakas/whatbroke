const APP_STORE_HOST = "apps.apple.com";
const APP_ID_PATTERN = /\/id(\d+)\/?$/;

export function parseAppStoreId(link: string): string | null {
  const url = URL.parse(link);

  if (url?.hostname !== APP_STORE_HOST) {
    return null;
  }

  const match = APP_ID_PATTERN.exec(url.pathname);
  return match?.[1] ?? null;
}
