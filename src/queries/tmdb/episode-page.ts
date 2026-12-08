import { queryOptions } from "@tanstack/react-query";
import { getEpisodePage } from "@/lib/actions";

export const episodePageKeys = {
  all: ["users", "me", "episode-page"] as const,
  episode: (showId: number, season: number, episode: number) =>
    [...episodePageKeys.all, showId, season, episode] as const,
};

export function episodePageQueryOptions(
  showId: number,
  seasonNumber: number,
  episodeNumber: number,
) {
  return queryOptions({
    queryKey: episodePageKeys.episode(showId, seasonNumber, episodeNumber),
    queryFn: () =>
      getEpisodePage({ data: { showId, seasonNumber, episodeNumber } }),
  });
}
