import type { SeriesWithWatchedKeys } from "@/lib/library-service";

/** TMDB uses "Canceled"; treat any non-returning terminal state as concluded. */
export function isTmdbSeriesConcluded(
  status: string | undefined | null,
): boolean {
  if (!status) return false;
  const s = status.toLowerCase().trim();
  return s === "ended" || s === "canceled" || s === "cancelled";
}

export type LibraryAiringSection = "upcoming" | "returning" | "ended";

export function libraryAiringSection(
  show: SeriesWithWatchedKeys,
): LibraryAiringSection {
  if (isTmdbSeriesConcluded(show.status)) {
    return "ended";
  }
  if (show.next_episode_to_air) {
    return "upcoming";
  }
  return "returning";
}

export type EpisodeRef = { season: number; episode: number };

type AiringFields = Pick<
  SeriesWithWatchedKeys,
  "status" | "seasons" | "last_episode_to_air"
>;

/** Regular-season episode slots that have aired, in viewing order. */
export function airedEpisodes(show: AiringFields): EpisodeRef[] {
  const concluded = isTmdbSeriesConcluded(show.status);
  const last = show.last_episode_to_air;
  if (!concluded && !last) return [];

  const result: EpisodeRef[] = [];
  const seasons = (show.seasons ?? [])
    .filter((s) => s.season_number > 0)
    .sort((a, b) => a.season_number - b.season_number);

  for (const season of seasons) {
    if (!concluded && last && season.season_number > last.season_number) break;
    const count =
      !concluded && last && season.season_number === last.season_number
        ? last.episode_number
        : (season.episode_count ?? 0);
    for (let e = 1; e <= count; e++) {
      result.push({ season: season.season_number, episode: e });
    }
  }
  return result;
}

/** Aired vs watched counts for a library show. */
export function showProgress(show: SeriesWithWatchedKeys) {
  const watched = new Set(show.watchedEpisodeKeys);
  const aired = airedEpisodes(show);
  const watchedAired = aired.filter((r) =>
    watched.has(`${r.season}:${r.episode}`),
  ).length;
  return {
    aired: aired.length,
    watched: watchedAired,
    left: aired.length - watchedAired,
    percent: aired.length ? Math.floor((watchedAired / aired.length) * 100) : 0,
  };
}
