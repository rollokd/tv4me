import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import Search from "@/components/app/search";
import SearchResults from "@/components/app/searchResults";

export const Route = createFileRoute("/(app)/search/")({
  validateSearch: z.object({ query: z.string().catch("") }),
  component: SearchPage,
});

function SearchPage() {
  const { query } = Route.useSearch();
  const { session } = Route.useRouteContext();
  return (
    <div className="flex grow flex-col p-5">
      <div className="flex grow flex-col rounded-lg p-5">
        <Search placeholder="Search for a show" defaultValue={query} />
        <SearchResults query={query} id={session.user.id} />
      </div>
    </div>
  );
}
