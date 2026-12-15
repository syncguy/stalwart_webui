// Schema response identity; independent of any translation catalogue.
export function extractSchemaHash(url: string, expectedOrigin: string): string | null {
  try {
    const responseUrl = new URL(url);
    if (responseUrl.origin !== new URL(expectedOrigin).origin) return null;
    const match = /^\/api\/schema\/([A-Za-z0-9_-]{43})$/.exec(responseUrl.pathname);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}
