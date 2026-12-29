import { getRouteApi } from "@tanstack/react-router";

const rootRoute = getRouteApi("__root__");

/** The viewer's locale, resolved once during SSR (see the root loader). */
export function useLocale() {
  return rootRoute.useLoaderData().locale;
}

/**
 * Formats TMDB air dates ("2026-12-07") in the viewer's locale. The locale
 * comes from the root loader so SSR and the browser agree, and the time zone
 * is UTC because TMDB dates have no time and parse as UTC midnight.
 */
export function usePrettyDate() {
  const locale = useLocale();
  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  return (date: string) => formatter.format(new Date(date));
}

// Widths TMDB's image CDN serves for any image type.
const TMDB_WIDTHS = [92, 154, 185, 300, 342, 500, 780, 1280] as const;

/**
 * Smallest TMDB size at least `width` pixels wide (TmdbImage adds the 2x),
 * capped at w1280 so a 2x backdrop never pulls the full-size original.
 */
export const imageLoader = ({ src, width }: { src: string; width: number }) => {
  const size = TMDB_WIDTHS.find((w) => w >= width) ?? 1280;
  return `https://image.tmdb.org/t/p/w${size}${src}`;
};

/** "S02 E08" */
export function episodeCode(season: number, episode: number) {
  return `S${String(season).padStart(2, "0")} E${String(episode).padStart(2, "0")}`;
}
