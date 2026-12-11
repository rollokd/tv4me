import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { getShow, getTvEpisode } from "./api";
import type { SeriesExtended } from "./definitions";
import { episodeWatches, shows } from "./schema/shows-schema";
import { tmdbEpisodeDetailSchema, type TmdbEpisodeDetail } from "./tmdb-episode";

export type EpisodeNeighbour = { seasonNumber: number; episodeNumber: number };

export type EpisodePage = {
  show: {
    id: number;
    name: string;
    posterPath: string | null;
    backdropPath: string | null;
  };
  episode: TmdbEpisodeDetail;
  inLibrary: boolean;
  watched: boolean;
  /** Decided on the server, so SSR and hydration can't disagree near midnight. */
  aired: boolean;
  previous: EpisodeNeighbour | null;
  next: EpisodeNeighbour | null;
};

function episodeCount(show: SeriesExtended, season: number) {
  return show.seasons?.find((s) => s.season_number === season)?.episode_count;
}

/** The episode before and after this one, crossing season boundaries.
 *  Specials (season 0) only link within season 0. */
function neighbours(show: SeriesExtended, season: number, episode: number) {
  const regular = (show.seasons ?? [])
    .map((s) => s.season_number)
    .filter((n) => (season === 0 ? n === 0 : n > 0))
    .sort((a, b) => a - b);

  let previous: EpisodeNeighbour | null = null;
  if (episode > 1) {
    previous = { seasonNumber: season, episodeNumber: episode - 1 };
  } else {
    const prevSeason = regular.filter((n) => n < season).at(-1);
    const count = prevSeason !== undefined ? episodeCount(show, prevSeason) : 0;
    if (prevSeason !== undefined && count) {
      previous = { seasonNumber: prevSeason, episodeNumber: count };
    }
  }

  let next: EpisodeNeighbour | null = null;
  const count = episodeCount(show, season) ?? 0;
  if (episode < count) {
    next = { seasonNumber: season, episodeNumber: episode + 1 };
  } else {
    const nextSeason = regular.find((n) => n > season);
    if (nextSeason !== undefined && (episodeCount(show, nextSeason) ?? 0) > 0) {
      next = { seasonNumber: nextSeason, episodeNumber: 1 };
    }
  }

  return { previous, next };
}

/** TMDB's 404, which api.ts turns into this message. */
function isTmdbNotFound(error: unknown) {
  return error instanceof Error && error.message === "Show not found";
}

/** Null when TMDB has no such show or episode. */
export async function getEpisodePageData(
  userId: string,
  showId: number,
  season: number,
  episode: number,
): Promise<EpisodePage | null> {
  const orNull = <T,>(promise: Promise<T>) =>
    promise.catch((error: unknown) => {
      if (isTmdbNotFound(error)) return null;
      throw error;
    });

  const [show, rawEpisode, libraryRows, watchRows] = await Promise.all([
    orNull(getShow(showId)),
    orNull(getTvEpisode(showId, season, episode)),
    db
      .select({ id: shows.tmdbTvId })
      .from(shows)
      .where(and(eq(shows.userId, userId), eq(shows.tmdbTvId, showId)))
      .limit(1),
    db
      .select({ id: episodeWatches.id })
      .from(episodeWatches)
      .where(
        and(
          eq(episodeWatches.userId, userId),
          eq(episodeWatches.tmdbTvId, showId),
          eq(episodeWatches.watchthrough, 0),
          eq(episodeWatches.seasonNumber, season),
          eq(episodeWatches.episodeNumber, episode),
        ),
      )
      .limit(1),
  ]);

  const parsed = tmdbEpisodeDetailSchema.safeParse(rawEpisode);
  if (!show || !parsed.success) return null;

  return {
    show: {
      id: show.id,
      name: show.name,
      posterPath: show.poster_path ?? null,
      backdropPath: show.backdrop_path ?? null,
    },
    episode: parsed.data,
    inLibrary: libraryRows.length > 0,
    aired:
      !!parsed.data.air_date &&
      parsed.data.air_date <= new Date().toISOString().slice(0, 10),
    watched: watchRows.length > 0,
    ...neighbours(show, season, episode),
  };
}
