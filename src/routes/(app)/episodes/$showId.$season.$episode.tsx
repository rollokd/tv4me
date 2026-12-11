import { Link, createFileRoute, notFound } from "@tanstack/react-router";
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
  loader: async ({ params, context }) => {
    const { showId, season, episode } = parseParams(params);
    const data = await context.queryClient.ensureQueryData(
      episodePageQueryOptions(showId, season, episode),
    );
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [{ title: `${loaderData.episode.name} · ${loaderData.show.name} · TV4Me` }]
      : [],
  }),
  component: EpisodeRoute,
  notFoundComponent: EpisodeNotFound,
});

function EpisodeNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">Episode not found</h1>
      <p className="text-sm text-muted-foreground">
        TMDB doesn&apos;t have this episode. The link may be wrong, or the
        episode may have been removed.
      </p>
      <Link
        to="/watch-list"
        search={{ tab: "up-next" }}
        className="text-sm font-medium text-accent hover:underline"
      >
        Back to Watchlist
      </Link>
    </div>
  );
}

function EpisodeRoute() {
  const { showId, season, episode } = parseParams(Route.useParams());
  const { data } = useSuspenseQuery(
    episodePageQueryOptions(showId, season, episode),
  );
  // The loader already threw notFound() for null; this keeps the types honest.
  if (!data) throw notFound();
  return <EpisodePageView data={data} />;
}
