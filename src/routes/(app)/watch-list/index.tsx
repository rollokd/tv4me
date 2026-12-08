import { useMemo } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDaysIcon, ListChecksIcon, SearchIcon } from "lucide-react";
import { z } from "zod";
import clsx from "clsx";
import UpNextList from "@/components/app/watchlist/up-next-list";
import UpcomingList from "@/components/app/watchlist/upcoming-list";
import { watchlistQueryOptions } from "@/queries/users/watchlist";
import {
  FilterChips,
  SortMenu,
  type Option,
} from "@/components/app/list-controls";
import type { UpNextItem } from "@/lib/watchlist";

const tabSchema = z.enum(["up-next", "upcoming"]);
type Tab = z.infer<typeof tabSchema>;
const sortSchema = z.enum(["recent", "name", "fewest-left", "newest"]);
type Sort = z.infer<typeof sortSchema>;
const filterSchema = z.enum(["all", "new", "started", "not-started"]);
type Filter = z.infer<typeof filterSchema>;

export const Route = createFileRoute("/(app)/watch-list/")({
  validateSearch: z.object({
    tab: tabSchema.catch("up-next"),
    sort: sortSchema.optional().catch(undefined),
    filter: filterSchema.optional().catch(undefined),
  }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(watchlistQueryOptions()),
  component: WatchlistPage,
});

const sortOptions: Option<Sort>[] = [
  { value: "recent", label: "Recently watched" },
  { value: "newest", label: "Newest episode" },
  { value: "fewest-left", label: "Fewest left" },
  { value: "name", label: "Name" },
];

const filterOptions: Option<Filter>[] = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "started", label: "In progress" },
  { value: "not-started", label: "Not started" },
];

const filters: Record<Filter, (item: UpNextItem) => boolean> = {
  all: () => true,
  new: (item) => item.isNew,
  started: (item) => item.watched > 0,
  "not-started": (item) => item.watched === 0,
};

/** The server already orders by "recent"; the rest sort on the client. */
function sortItems(items: UpNextItem[], sort: Sort) {
  if (sort === "recent") return items;
  const sorted = [...items];
  if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "fewest-left") sorted.sort((a, b) => a.remaining - b.remaining);
  if (sort === "newest")
    sorted.sort((a, b) =>
      (b.next.airDate ?? "").localeCompare(a.next.airDate ?? ""),
    );
  return sorted;
}

const tabs: { id: Tab; label: string; icon: typeof ListChecksIcon }[] = [
  { id: "up-next", label: "Up next", icon: ListChecksIcon },
  { id: "upcoming", label: "Upcoming", icon: CalendarDaysIcon },
];

function WatchlistPage() {
  const { tab, sort = "recent", filter = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(watchlistQueryOptions());
  const filterCounts = useMemo(
    () =>
      Object.fromEntries(
        filterOptions.map((o) => [
          o.value,
          data.upNext.filter(filters[o.value]).length,
        ]),
      ) as Record<Filter, number>,
    [data.upNext],
  );
  const upNext = useMemo(
    () => sortItems(data.upNext.filter(filters[filter]), sort),
    [data.upNext, filter, sort],
  );
  // Defaults are left out of the URL.
  const setSearch = (next: { sort?: Sort; filter?: Filter }) => {
    const merged = { sort, filter, ...next };
    void navigate({
      search: (prev) => ({
        ...prev,
        sort: merged.sort === "recent" ? undefined : merged.sort,
        filter: merged.filter === "all" ? undefined : merged.filter,
      }),
      replace: true,
      resetScroll: false,
    });
  };
  const counts: Record<Tab, number> = {
    "up-next": data.upNext.length,
    upcoming: data.upcoming.length,
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-2xl px-4 pb-12 pt-6">
        <h1 className="text-2xl font-semibold tracking-tight">Watchlist</h1>

        <nav
          aria-label="Watchlist views"
          className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-muted/60 p-1"
        >
          {tabs.map((t) => {
            const active = t.id === tab;
            return (
              <Link
                key={t.id}
                to="."
                search={{ tab: t.id }}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <t.icon className="size-4" />
                {t.label}
                <span className="tabular-nums text-xs text-muted-foreground">
                  {counts[t.id]}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-6">
          {tab === "up-next" ? (
            data.upNext.length > 0 ? (
              <>
                <div className="mb-5 flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <FilterChips
                      label="Filter up next"
                      options={filterOptions}
                      value={filter}
                      counts={filterCounts}
                      onChange={(f) => setSearch({ filter: f })}
                    />
                  </div>
                  <SortMenu
                    options={sortOptions}
                    value={sort}
                    onChange={(s) => setSearch({ sort: s })}
                  />
                </div>
                {upNext.length > 0 ? (
                  <UpNextList items={upNext} />
                ) : (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    No shows match this filter.
                  </p>
                )}
              </>
            ) : (
              <EmptyState
                title="You're all caught up"
                body="Every aired episode of your active shows is watched. New episodes will appear here as they air."
              />
            )
          ) : data.upcoming.length > 0 ? (
            <UpcomingList items={data.upcoming} />
          ) : (
            <EmptyState
              title="Nothing scheduled"
              body="None of your shows have an announced next episode yet."
            />
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        {body}
      </p>
      <Link
        to="/search"
        search={{ query: "" }}
        className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline"
      >
        <SearchIcon className="size-4" />
        Find more shows
      </Link>
    </div>
  );
}
