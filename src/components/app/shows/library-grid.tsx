import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { SearchIcon, TvIcon } from "lucide-react";
import Image from "@/components/tmdb-image";
import {
  FilterChips,
  SortMenu,
  type Option,
} from "@/components/app/list-controls";
import { imageLoader, useLocale } from "@/lib/client-utils";
import type { SeriesWithWatchedKeys } from "@/lib/library-service";
import type { ShowStatus } from "@/lib/shows";
import { isTmdbSeriesConcluded, showProgress } from "@/lib/tmdb-airing";

export type LibraryStatusFilter = ShowStatus | "all";
export type LibrarySort = "airing" | "recent" | "name" | "most-left";

const statusOptions: Option<LibraryStatusFilter>[] = [
  { value: "active", label: "Watching" },
  { value: "paused", label: "Paused" },
  { value: "abandoned", label: "Abandoned" },
  { value: "all", label: "All" },
];

const sortOptions: Option<LibrarySort>[] = [
  { value: "airing", label: "Airing next" },
  { value: "recent", label: "Recently aired" },
  { value: "most-left", label: "Most left" },
  { value: "name", label: "Name" },
];

type Row = {
  show: SeriesWithWatchedKeys;
  progress: ReturnType<typeof showProgress>;
};

function sortRows(rows: Row[], sort: LibrarySort) {
  const sorted = [...rows];
  const lastAired = (r: Row) => r.show.last_air_date ?? "";
  switch (sort) {
    case "name":
      return sorted.sort((a, b) => a.show.name.localeCompare(b.show.name));
    case "most-left":
      return sorted.sort((a, b) => b.progress.left - a.progress.left);
    case "recent":
      return sorted.sort((a, b) => lastAired(b).localeCompare(lastAired(a)));
    case "airing":
      // Scheduled shows by date, then everything else by last air date.
      return sorted.sort((a, b) => {
        const na = a.show.next_episode_to_air?.air_date;
        const nb = b.show.next_episode_to_air?.air_date;
        if (na && nb) return na.localeCompare(nb);
        if (na) return -1;
        if (nb) return 1;
        return lastAired(b).localeCompare(lastAired(a));
      });
  }
}

export default function LibraryGrid({
  series,
  status,
  sort,
  onChange,
}: {
  series: SeriesWithWatchedKeys[];
  status: LibraryStatusFilter;
  sort: LibrarySort;
  onChange: (next: { status?: LibraryStatusFilter; sort?: LibrarySort }) => void;
}) {
  const rows = useMemo(
    () => series.map((show) => ({ show, progress: showProgress(show) })),
    [series],
  );
  const counts = useMemo(() => {
    const c: Record<LibraryStatusFilter, number> = {
      active: 0,
      paused: 0,
      abandoned: 0,
      all: rows.length,
    };
    for (const r of rows) c[r.show.libraryStatus] += 1;
    return c;
  }, [rows]);
  const visible = useMemo(
    () =>
      sortRows(
        rows.filter((r) => status === "all" || r.show.libraryStatus === status),
        sort,
      ),
    [rows, status, sort],
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Library</h1>
        <p className="text-sm tabular-nums text-muted-foreground">
          {rows.length} {rows.length === 1 ? "show" : "shows"}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <FilterChips
            label="Filter by status"
            options={statusOptions}
            value={status}
            counts={counts}
            onChange={(s) => onChange({ status: s })}
          />
        </div>
        <SortMenu
          options={sortOptions}
          value={sort}
          onChange={(s) => onChange({ sort: s })}
        />
      </div>

      {visible.length ? (
        <ul className="mt-6 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
          {visible.map((r) => (
            <li key={r.show.id}>
              <PosterCard row={r} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
          <p className="font-medium">
            {rows.length ? "No shows here" : "Your library is empty"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            {rows.length
              ? "Try another filter."
              : "Search for a show and add it to start tracking."}
          </p>
          <Link
            to="/search"
            search={{ query: "" }}
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-accent hover:underline"
          >
            <SearchIcon className="size-4" />
            Find shows
          </Link>
        </div>
      )}
    </div>
  );
}

function PosterCard({ row }: { row: Row }) {
  const { show, progress } = row;
  const locale = useLocale();
  const next = show.next_episode_to_air?.air_date;
  const nextLabel = next
    ? new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }).format(new Date(next))
    : null;

  const subtitle =
    progress.aired === 0
      ? "Not aired yet"
      : progress.left === 0
        ? isTmdbSeriesConcluded(show.status)
          ? "Finished"
          : "Caught up"
        : progress.watched === 0
          ? "Not started"
          : `${progress.left} left`;

  return (
    <Link
      to="/shows/$id"
      params={{ id: String(show.id) }}
      className="group block space-y-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-muted">
        {show.poster_path ? (
          <Image
            loader={imageLoader}
            src={show.poster_path}
            alt=""
            width={185}
            height={278}
            className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <TvIcon className="size-6 text-muted-foreground" />
          </div>
        )}
        {nextLabel ? (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-background/85 px-2 py-0.5 text-[11px] font-medium text-accent backdrop-blur-md">
            {nextLabel}
          </span>
        ) : null}
        {progress.aired > 0 ? (
          <div
            className="absolute inset-x-0 bottom-0 h-1 bg-black/40"
            role="progressbar"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${show.name} progress`}
          >
            <div
              className="h-full bg-accent"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        ) : null}
      </div>
      <div className="px-0.5">
        <p className="truncate text-sm font-medium leading-tight">
          {show.name}
        </p>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
    </Link>
  );
}
