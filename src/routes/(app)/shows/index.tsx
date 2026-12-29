import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import LibraryGrid, {
  type LibrarySort,
  type LibraryStatusFilter,
} from "@/components/app/shows/library-grid";
import { useShowsShell } from "@/components/app/shows/shows-shell";

export const Route = createFileRoute("/(app)/shows/")({
  validateSearch: z.object({
    status: z
      .enum(["active", "paused", "abandoned", "all"])
      .optional()
      .catch(undefined),
    sort: z
      .enum(["airing", "recent", "name", "most-left"])
      .optional()
      .catch(undefined),
  }),
  head: () => ({ meta: [{ title: "Library · TV4Me" }] }),
  component: LibraryPage,
});

function LibraryPage() {
  const { series } = useShowsShell();
  const { status = "active", sort = "airing" } = Route.useSearch();
  const navigate = Route.useNavigate();

  // Defaults are left out of the URL.
  const onChange = (next: {
    status?: LibraryStatusFilter;
    sort?: LibrarySort;
  }) => {
    const merged = { status, sort, ...next };
    void navigate({
      search: {
        status: merged.status === "active" ? undefined : merged.status,
        sort: merged.sort === "airing" ? undefined : merged.sort,
      },
      replace: true,
      resetScroll: false,
    });
  };

  return (
    <LibraryGrid
      series={series}
      status={status}
      sort={sort}
      onChange={onChange}
    />
  );
}
