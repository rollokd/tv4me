import { Outlet, createFileRoute } from "@tanstack/react-router";
import ShowsShell from "@/components/app/shows/shows-shell";
import { getLibrary } from "@/lib/actions";

export const Route = createFileRoute("/(app)/shows")({
  loader: () => getLibrary(),
  component: ShowsLayout,
});

function ShowsLayout() {
  const series = Route.useLoaderData();
  return (
    <ShowsShell series={series}>
      <Outlet />
    </ShowsShell>
  );
}
