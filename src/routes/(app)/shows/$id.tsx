import { createFileRoute, notFound } from "@tanstack/react-router";
import ShowDetailsPane from "@/components/app/shows/show-details-pane";

export const Route = createFileRoute("/(app)/shows/$id")({
  loader: ({ params }) => {
    const showId = Number(params.id);
    if (!Number.isInteger(showId) || showId <= 0) throw notFound();
    return showId;
  },
  component: ShowPage,
});

function ShowPage() {
  return <ShowDetailsPane showId={Route.useLoaderData()} />;
}
