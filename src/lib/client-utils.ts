import { getRouteApi } from "@tanstack/react-router";

const rootRoute = getRouteApi("__root__");

/**
 * Formats TMDB air dates ("2026-12-07") in the viewer's locale. The locale
 * comes from the root loader so SSR and the browser agree, and the time zone
 * is UTC because TMDB dates have no time and parse as UTC midnight.
 */
export function usePrettyDate() {
  const { locale } = rootRoute.useLoaderData();
  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  return (date: string) => formatter.format(new Date(date));
}
// TMDB serves fixed widths; pick the smallest that covers 2x the rendered width.
const TMDB_WIDTHS = [92, 154, 185, 342, 500, 780] as const;

export const imageLoader = ({ src, width }: { src: string; width?: number }) => {
  const target = (width ?? 500) * 2;
  const size = TMDB_WIDTHS.find((w) => w >= target);
  return `https://image.tmdb.org/t/p/${size ? `w${size}` : "original"}${src}`;
};
