import { getTvEpisode } from "./api";
import { mapWithConcurrency } from "./concurrency";
import type { SeriesExtended } from "./definitions";
import {
  getUserLibraryWithProgress,
  type SeriesWithWatchedKeys,
} from "./library-service";
import { getLastWatchedAtByShow, watchedKey } from "./shows";
import { isTmdbSeriesConcluded } from "./tmdb-airing";
import { tmdbEpisodeDetailSchema } from "./tmdb-episode";

const EPISODE_CONCURRENCY = 4;
/** An unwatched episode that aired this recently is flagged "New". */
const NEW_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

export type WatchlistEpisode = {
  seasonNumber: number;
  episodeNumber: number;
  name: string | null;
  stillPath: string | null;
  airDate: string | null;
  runtime: number | null;
};

export type UpNextItem = {
  showId: number;
  name: string;
  posterPath: string | null;
  year: string | null;
  watched: number;
  aired: number;
  /** Unwatched aired episodes after this one. */
  remaining: number;
  isNew: boolean;
  lastWatchedAt: string | null;
  next: WatchlistEpisode;
};

export type UpcomingItem = {
  showId: number;
  showName: string;
  posterPath: string | null;
  episode: WatchlistEpisode;
};

export type Watchlist = {
  upNext: UpNextItem[];
  upcoming: UpcomingItem[];
};

type EpisodeRef = { season: number; episode: number };

/** Regular-season episode slots that have aired, in viewing order. */
function airedEpisodes(show: SeriesExtended): EpisodeRef[] {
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

async function episodeDetails(
  showId: number,
  ref: EpisodeRef,
): Promise<WatchlistEpisode> {
  const fallback: WatchlistEpisode = {
    seasonNumber: ref.season,
    episodeNumber: ref.episode,
    name: null,
    stillPath: null,
    airDate: null,
    runtime: null,
  };
  try {
    const parsed = tmdbEpisodeDetailSchema.safeParse(
      await getTvEpisode(showId, ref.season, ref.episode),
    );
    if (!parsed.success) return fallback;
    return {
      ...fallback,
      name: parsed.data.name,
      stillPath: parsed.data.still_path ?? null,
      airDate: parsed.data.air_date ?? null,
      runtime: parsed.data.runtime ?? null,
    };
  } catch {
    // One missing episode shouldn't break the whole watchlist.
    return fallback;
  }
}

function yearOf(date: string | null | undefined) {
  return date ? date.slice(0, 4) : null;
}

function buildUpNext(
  show: SeriesWithWatchedKeys,
  lastWatchedAt: Date | null | undefined,
) {
  const watched = new Set(show.watchedEpisodeKeys);
  const aired = airedEpisodes(show);
  const unwatched = aired.filter(
    (ref) => !watched.has(watchedKey(ref.season, ref.episode)),
  );
  if (unwatched.length === 0) return null;
  return {
    show,
    nextRef: unwatched[0]!,
    watched: aired.length - unwatched.length,
    aired: aired.length,
    remaining: unwatched.length - 1,
    lastWatchedAt: lastWatchedAt ? lastWatchedAt.toISOString() : null,
  };
}

export async function getUserWatchlist(userId: string): Promise<Watchlist> {
  const [library, lastWatched] = await Promise.all([
    getUserLibraryWithProgress(userId),
    getLastWatchedAtByShow(userId),
  ]);

  // Up next: active shows with an aired, unwatched episode. Shows you've
  // watched most recently come first, then ones you haven't started.
  const candidates = library
    .filter((show) => show.libraryStatus === "active")
    .map((show) => buildUpNext(show, lastWatched.get(show.id)))
    .filter((c): c is NonNullable<typeof c> => c !== null)
    .sort((a, b) => {
      if (a.lastWatchedAt && b.lastWatchedAt)
        return b.lastWatchedAt.localeCompare(a.lastWatchedAt);
      if (a.lastWatchedAt) return -1;
      if (b.lastWatchedAt) return 1;
      return a.show.name.localeCompare(b.show.name);
    });

  const now = Date.now();
  const upNext = await mapWithConcurrency(
    candidates,
    EPISODE_CONCURRENCY,
    async (c): Promise<UpNextItem> => {
      const next = await episodeDetails(c.show.id, c.nextRef);
      const airedAt = next.airDate ? Date.parse(next.airDate) : NaN;
      return {
        showId: c.show.id,
        name: c.show.name,
        posterPath: c.show.poster_path ?? null,
        year: yearOf(c.show.first_air_date),
        watched: c.watched,
        aired: c.aired,
        remaining: c.remaining,
        isNew: Number.isFinite(airedAt) && now - airedAt < NEW_WINDOW_MS,
        lastWatchedAt: c.lastWatchedAt,
        next,
      };
    },
  );

  // Upcoming: the next scheduled episode of every show you haven't abandoned.
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = library
    .filter(
      (show) =>
        show.libraryStatus !== "abandoned" &&
        show.next_episode_to_air?.air_date &&
        show.next_episode_to_air.air_date >= today,
    )
    .map((show): UpcomingItem => {
      const ep = show.next_episode_to_air!;
      return {
        showId: show.id,
        showName: show.name,
        posterPath: show.poster_path ?? null,
        episode: {
          seasonNumber: ep.season_number,
          episodeNumber: ep.episode_number,
          name: ep.name || null,
          stillPath: ep.still_path ?? null,
          airDate: ep.air_date,
          runtime: ep.runtime ?? null,
        },
      };
    })
    .sort((a, b) =>
      (a.episode.airDate ?? "").localeCompare(b.episode.airDate ?? ""),
    );

  return { upNext, upcoming };
}
