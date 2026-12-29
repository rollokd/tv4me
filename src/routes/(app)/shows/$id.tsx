import { createFileRoute, notFound } from "@tanstack/react-router";
import ShowDetailsPane from "@/components/app/shows/show-details-pane";

export const Route = createFileRoute("/(app)/shows/$id")({
  loader: async ({ params, parentMatchPromise }) => {
    const showId = Number(params.id);
    if (!Number.isInteger(showId) || showId <= 0) throw notFound();
    // The library comes from the parent /shows loader; only the name is needed here.
    const library = (await parentMatchPromise).loaderData;
    const name = library?.find((show) => show.id === showId)?.name;
    return { showId, name };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.name
          ? `${loaderData.name} · TV4Me`
          : "Library · TV4Me",
      },
    ],
  }),
  component: ShowPage,
});

function ShowPage() {
  return <ShowDetailsPane showId={Route.useLoaderData().showId} />;
}
