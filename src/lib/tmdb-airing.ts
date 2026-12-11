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
  "status" | "seasons" | "last_episode_to_air" | "next_episode_to_air"
>;

/**
 * The last regular-season episode that has aired, as [season, episode], or
 * null when nothing has. TMDB's last_episode_to_air can be a special
 * (season 0), which says nothing about regular seasons, so fall back to the
 * episode before next_episode_to_air, or to seasons whose premiere is past.
 */
function lastAiredRegular(
  show: AiringFields,
  now: number,
): EpisodeRef | null {
  const last = show.last_episode_to_air;
  if (last && last.season_number > 0) {
    return { season: last.season_number, episode: last.episode_number };
  }

  const regular = (show.seasons ?? [])
    .filter((s) => s.season_number > 0)
    .sort((a, b) => a.season_number - b.season_number);

  const next = show.next_episode_to_air;
  if (next && next.season_number > 0) {
    if (next.episode_number > 1) {
      return { season: next.season_number, episode: next.episode_number - 1 };
    }
    const before = regular.filter((s) => s.season_number < next.season_number);
    const prev = before[before.length - 1];
    return prev
      ? { season: prev.season_number, episode: prev.episode_count ?? 0 }
      : null;
  }

  const premiered = regular.filter(
    (s) => s.air_date && new Date(s.air_date).getTime() <= now,
  );
  const latest = premiered[premiered.length - 1];
  return latest
    ? { season: latest.season_number, episode: latest.episode_count ?? 0 }
    : null;
}

/** Regular-season episode slots that have aired, in viewing order. */
export function airedEpisodes(
  show: AiringFields,
  now: number = Date.now(),
): EpisodeRef[] {
  const concluded = isTmdbSeriesConcluded(show.status);
  const last = concluded ? null : lastAiredRegular(show, now);
  if (!concluded && !last) return [];

  const result: EpisodeRef[] = [];
  const seasons = (show.seasons ?? [])
    .filter((s) => s.season_number > 0)
    .sort((a, b) => a.season_number - b.season_number);

  for (const season of seasons) {
    if (last && season.season_number > last.season) break;
    const count =
      last && season.season_number === last.season
        ? last.episode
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
