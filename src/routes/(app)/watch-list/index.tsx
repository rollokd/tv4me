import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDaysIcon, ListChecksIcon, SearchIcon } from "lucide-react";
import { z } from "zod";
import clsx from "clsx";
import UpNextList from "@/components/app/watchlist/up-next-list";
import UpcomingList from "@/components/app/watchlist/upcoming-list";
import { watchlistQueryOptions } from "@/queries/users/watchlist";

const tabSchema = z.enum(["up-next", "upcoming"]);
type Tab = z.infer<typeof tabSchema>;

export const Route = createFileRoute("/(app)/watch-list/")({
  validateSearch: z.object({ tab: tabSchema.catch("up-next") }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(watchlistQueryOptions()),
  component: WatchlistPage,
});

const tabs: { id: Tab; label: string; icon: typeof ListChecksIcon }[] = [
  { id: "up-next", label: "Up next", icon: ListChecksIcon },
  { id: "upcoming", label: "Upcoming", icon: CalendarDaysIcon },
];

function WatchlistPage() {
  const { tab } = Route.useSearch();
  const { data } = useSuspenseQuery(watchlistQueryOptions());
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
              <UpNextList items={data.upNext} />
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
