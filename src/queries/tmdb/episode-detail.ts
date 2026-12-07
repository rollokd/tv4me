import { queryOptions } from "@tanstack/react-query";
import { getEpisodeDetails } from "@/lib/actions";

export type { TmdbEpisodeDetail } from "@/lib/tmdb-episode";

export const tmdbEpisodeDetailKeys = {
  all: ["tmdb", "episode-detail"] as const,
  episode: (showId: number, season: number, episode: number) =>
    [...tmdbEpisodeDetailKeys.all, showId, season, episode] as const,
};

export async function fetchTmdbEpisodeDetail(
  showId: number,
  seasonNumber: number,
  episodeNumber: number,
) {
  return getEpisodeDetails({
    data: { showId, seasonNumber, episodeNumber },
  });
}

export function tmdbEpisodeDetailQueryOptions(
  showId: number,
  seasonNumber: number,
  episodeNumber: number,
  enabled: boolean,
) {
  return queryOptions({
    queryKey: tmdbEpisodeDetailKeys.episode(
      showId,
      seasonNumber,
      episodeNumber,
    ),
    queryFn: () => fetchTmdbEpisodeDetail(showId, seasonNumber, episodeNumber),
    enabled,
  });
}
