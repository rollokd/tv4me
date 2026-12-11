import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { z } from "zod";
import { auth } from "./auth";
import { tmdbEpisodeDetailSchema } from "./tmdb-episode";
import { getSearchResults, getSeriesInfo, getShow, getTvEpisode } from "./api";
import {
  deleteUserShow,
  getUserLibraryPayloadForApi,
  getUserLibraryWithProgress,
  insertUserShow,
  markEpisodesWatched,
  unmarkEpisodeWatched,
  updateUserShowStatus,
} from "./library-service";
import { getUserWatchlist } from "./watchlist";
import { getEpisodePageData } from "./episode-page";
import { getUserProfileStats } from "./profile-stats";

const showStatusSchema = z.enum(["active", "paused", "abandoned"]);
const episodeTargetSchema = z.object({
  seasonNumber: z.number().int().nonnegative(),
  episodeNumber: z.number().int().positive(),
});

async function requireSession() {
  const session = await auth.api.getSession({ headers: getRequestHeaders() });
  if (!session) throw new Error("Unauthorized");
  return session;
}

export const getSession = createServerFn({ method: "GET" }).handler(
  async () => {
    const session = await auth.api.getSession({ headers: getRequestHeaders() });
    return session
      ? {
          user: {
            id: session.user.id,
            name: session.user.name,
            email: session.user.email,
          },
        }
      : null;
  },
);

export const getLibrary = createServerFn({ method: "GET" }).handler(
  async () => {
    const session = await requireSession();
    return getUserLibraryWithProgress(session.user.id);
  },
);

export const getWatchlist = createServerFn({ method: "GET" }).handler(
  async () => {
    const session = await requireSession();
    return getUserWatchlist(session.user.id);
  },
);

export const getEpisodePage = createServerFn({ method: "GET" })
  .validator(
    z.object({
      showId: z.number().int().positive(),
      seasonNumber: z.number().int().nonnegative(),
      episodeNumber: z.number().int().positive(),
    }),
  )
  .handler(async ({ data }) => {
    const session = await requireSession();
    return getEpisodePageData(
      session.user.id,
      data.showId,
      data.seasonNumber,
      data.episodeNumber,
    );
  });

export const getProfileStats = createServerFn({ method: "GET" }).handler(
  async () => {
    const session = await requireSession();
    return getUserProfileStats(session.user.id);
  },
);

export const getLibraryPayload = createServerFn({ method: "GET" }).handler(
  async () => {
    const session = await requireSession();
    return getUserLibraryPayloadForApi(session.user.id);
  },
);

export const searchShows = createServerFn({ method: "GET" })
  .validator(z.object({ query: z.string().trim().min(1).max(100) }))
  .handler(async ({ data }) => {
    await requireSession();
    return getSearchResults(data.query);
  });

export const getShowDetails = createServerFn({ method: "GET" })
  .validator(z.object({ showId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await requireSession();
    return getSeriesInfo(data.showId);
  });

export const getEpisodeDetails = createServerFn({ method: "GET" })
  .validator(
    z.object({
      showId: z.number().int().positive(),
      seasonNumber: z.number().int().nonnegative(),
      episodeNumber: z.number().int().positive(),
    }),
  )
  .handler(async ({ data }) => {
    await requireSession();
    return tmdbEpisodeDetailSchema.parse(
      await getTvEpisode(data.showId, data.seasonNumber, data.episodeNumber),
    );
  });

/**
 * Sets one episode's watched state. It says what the state should be rather
 * than flipping it, so a tap on an out-of-date screen can't undo a watch.
 */
export const setEpisodeWatched = createServerFn({ method: "POST" })
  .validator(
    z.object({
      showId: z.number().int().positive(),
      seasonNumber: z.number().int().nonnegative(),
      episodeNumber: z.number().int().positive(),
      watched: z.boolean(),
      watchthrough: z.number().int().nonnegative().default(0),
    }),
  )
  .handler(async ({ data }) => {
    const session = await requireSession();
    if (data.watched) {
      await markEpisodesWatched(
        session.user.id,
        data.showId,
        [{ seasonNumber: data.seasonNumber, episodeNumber: data.episodeNumber }],
        data.watchthrough,
      );
    } else {
      await unmarkEpisodeWatched(
        session.user.id,
        data.showId,
        data.seasonNumber,
        data.episodeNumber,
        data.watchthrough,
      );
    }
    return "successful" as const;
  });

export const markWatchedEpisodes = createServerFn({ method: "POST" })
  .validator(
    z.object({
      showId: z.number().int().positive(),
      episodes: z.array(episodeTargetSchema).max(1000),
      watchthrough: z.number().int().nonnegative().default(0),
    }),
  )
  .handler(async ({ data }) => {
    const session = await requireSession();
    await markEpisodesWatched(
      session.user.id,
      data.showId,
      data.episodes,
      data.watchthrough,
    );
    return "successful" as const;
  });

export const addUserShow = createServerFn({ method: "POST" })
  .validator(z.object({ showId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    const detail = await getShow(data.showId);
    await insertUserShow(
      session.user.id,
      data.showId,
      detail.name ?? "Unknown show",
    );
    return "successful" as const;
  });

export const removeUserShow = createServerFn({ method: "POST" })
  .validator(z.object({ showId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    await deleteUserShow(session.user.id, data.showId);
    return "successful" as const;
  });

export const setUserShowStatus = createServerFn({ method: "POST" })
  .validator(
    z.object({
      showId: z.number().int().positive(),
      status: showStatusSchema,
    }),
  )
  .handler(async ({ data }) => {
    const session = await requireSession();
    await updateUserShowStatus(session.user.id, data.showId, data.status);
    return "successful" as const;
  });
