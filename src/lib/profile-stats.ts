import { and, count, eq, gte, sql } from "drizzle-orm";
import { db } from "../db";
import type { SeriesExtended } from "./definitions";
import { getUserLibraryWithProgress } from "./library-service";
import { user } from "./schema/auth-schema";
import { episodeWatches } from "./schema/shows-schema";
import { isTmdbSeriesConcluded, showProgress } from "./tmdb-airing";

export type ProfileStats = {
  name: string;
  memberSince: string | null;
  episodesWatched: number;
  minutesWatched: number;
  shows: {
    total: number;
    active: number;
    paused: number;
    abandoned: number;
    completed: number;
  };
  /** Last 12 months, oldest first. `month` is "YYYY-MM". */
  monthly: { month: string; episodes: number }[];
  topShows: {
    id: number;
    name: string;
    posterPath: string | null;
    episodes: number;
  }[];
  topGenres: { name: string; shows: number }[];
};

/** TMDB's typical episode length for a show, in minutes. */
function typicalRuntime(show: SeriesExtended) {
  const runtimes = show.episode_run_time?.filter((m) => m > 0) ?? [];
  if (runtimes.length) {
    return runtimes.reduce((a, b) => a + b, 0) / runtimes.length;
  }
  return show.last_episode_to_air?.runtime ?? 0;
}

function lastTwelveMonths(now: Date) {
  const months: string[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push(d.toISOString().slice(0, 7));
  }
  return months;
}

export async function getUserProfileStats(
  userId: string,
): Promise<ProfileStats> {
  const now = new Date();
  const months = lastTwelveMonths(now);
  const since = new Date(`${months[0]}-01T00:00:00Z`);
  const monthExpr = sql<string>`to_char(${episodeWatches.watchedAt}, 'YYYY-MM')`;

  const [[account], perShow, monthlyRows, library] = await Promise.all([
    db
      .select({ name: user.name, createdAt: user.createdAt })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1),
    db
      .select({ tmdbTvId: episodeWatches.tmdbTvId, episodes: count() })
      .from(episodeWatches)
      .where(eq(episodeWatches.userId, userId))
      .groupBy(episodeWatches.tmdbTvId),
    db
      .select({ month: monthExpr, episodes: count() })
      .from(episodeWatches)
      .where(
        and(
          eq(episodeWatches.userId, userId),
          gte(episodeWatches.watchedAt, since),
        ),
      )
      .groupBy(monthExpr),
    getUserLibraryWithProgress(userId),
  ]);

  const showById = new Map(library.map((s) => [s.id, s]));
  let episodesWatched = 0;
  let minutesWatched = 0;
  for (const row of perShow) {
    episodesWatched += row.episodes;
    const show = showById.get(row.tmdbTvId);
    if (show) minutesWatched += row.episodes * typicalRuntime(show);
  }

  const shows = { total: 0, active: 0, paused: 0, abandoned: 0, completed: 0 };
  const genres = new Map<string, number>();
  for (const show of library) {
    shows.total += 1;
    shows[show.libraryStatus] += 1;
    const progress = showProgress(show);
    if (
      isTmdbSeriesConcluded(show.status) &&
      progress.aired > 0 &&
      progress.left === 0
    ) {
      shows.completed += 1;
    }
    for (const genre of show.genres ?? []) {
      genres.set(genre.name, (genres.get(genre.name) ?? 0) + 1);
    }
  }

  const byMonth = new Map(monthlyRows.map((r) => [r.month, r.episodes]));

  return {
    name: account?.name ?? "",
    memberSince: account?.createdAt ? account.createdAt.toISOString() : null,
    episodesWatched,
    minutesWatched: Math.round(minutesWatched),
    shows,
    monthly: months.map((month) => ({
      month,
      episodes: byMonth.get(month) ?? 0,
    })),
    topShows: perShow
      .filter((r) => showById.has(r.tmdbTvId))
      .sort((a, b) => b.episodes - a.episodes)
      .slice(0, 5)
      .map((r) => {
        const show = showById.get(r.tmdbTvId)!;
        return {
          id: show.id,
          name: show.name,
          posterPath: show.poster_path ?? null,
          episodes: r.episodes,
        };
      }),
    topGenres: [...genres.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, shows: count })),
  };
}
