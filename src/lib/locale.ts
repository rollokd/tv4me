import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

export const DEFAULT_LOCALE = "en-GB";

function supportedLocale(candidates: readonly (string | undefined)[]) {
  for (const candidate of candidates) {
    if (!candidate || candidate === "*") continue;
    try {
      const [supported] = Intl.DateTimeFormat.supportedLocalesOf(candidate);
      if (supported) return supported;
    } catch {
      // Malformed language tag; try the next one.
    }
  }
  return DEFAULT_LOCALE;
}

// "en-US,en;q=0.9,fr;q=0.8" -> ["en-US", "en", "fr"] in preference order.
function parseAcceptLanguage(header: string | undefined) {
  if (!header) return [];
  return header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { tag: tag.trim(), q: q ? Number(q.trim().slice(2)) || 0 : 1 };
    })
    .filter((entry) => entry.tag && entry.q > 0)
    .sort((a, b) => b.q - a.q)
    .map((entry) => entry.tag);
}

/**
 * The viewer's preferred locale. On the server it comes from Accept-Language,
 * which mirrors the browser's language setting, so SSR output matches what
 * the browser would render and dates don't flash on hydration.
 */
export const getPreferredLocale = createIsomorphicFn()
  .server(() =>
    supportedLocale(parseAcceptLanguage(getRequestHeader("accept-language"))),
  )
  .client(() => supportedLocale(navigator.languages ?? [navigator.language]));
