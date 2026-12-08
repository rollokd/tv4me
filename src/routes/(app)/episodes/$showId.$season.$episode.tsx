import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import EpisodePageView from "@/components/app/episode/episode-page";
import { episodePageQueryOptions } from "@/queries/tmdb/episode-page";

function parseParams(params: {
  showId: string;
  season: string;
  episode: string;
}) {
  const showId = Number(params.showId);
  const season = Number(params.season);
  const episode = Number(params.episode);
  if (
    !Number.isInteger(showId) ||
    showId <= 0 ||
    !Number.isInteger(season) ||
    season < 0 ||
    !Number.isInteger(episode) ||
    episode <= 0
  ) {
    throw notFound();
  }
  return { showId, season, episode };
}

export const Route = createFileRoute("/(app)/episodes/$showId/$season/$episode")({
  loader: ({ params, context }) => {
    const { showId, season, episode } = parseParams(params);
    return context.queryClient.ensureQueryData(
      episodePageQueryOptions(showId, season, episode),
    );
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [{ title: `${loaderData.episode.name} · ${loaderData.show.name} · TV4Me` }]
      : [],
  }),
  component: EpisodeRoute,
});

function EpisodeRoute() {
  const { showId, season, episode } = parseParams(Route.useParams());
  const { data } = useSuspenseQuery(
    episodePageQueryOptions(showId, season, episode),
  );
  return <EpisodePageView data={data} />;
}
