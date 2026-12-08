import { Link } from "@tanstack/react-router";
import { TvIcon } from "lucide-react";
import Image from "@/components/tmdb-image";
import SignOutButton from "@/components/sign-out-button";
import { ModeToggle } from "@/components/theme-toggle";
import { imageLoader, useLocale } from "@/lib/client-utils";
import type { ProfileStats } from "@/lib/profile-stats";

/** "12d 4h", "7h 30m" or "45m". */
function formatDuration(minutes: number) {
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export default function ProfilePage({
  stats,
  email,
}: {
  stats: ProfileStats;
  email: string;
}) {
  const locale = useLocale();
  const number = new Intl.NumberFormat(locale);
  const memberSince = stats.memberSince
    ? new Intl.DateTimeFormat(locale, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(stats.memberSince))
    : null;
  const initial = (stats.name || email).trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-2xl space-y-8 px-4 pb-12 pt-6">
        <header className="flex items-center gap-4">
          <div
            aria-hidden
            className="flex size-16 shrink-0 items-center justify-center rounded-full bg-accent text-2xl font-semibold text-background"
          >
            {initial}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">
              {stats.name || "Your profile"}
            </h1>
            <p className="truncate text-sm text-muted-foreground">
              {memberSince ? `Tracking since ${memberSince}` : email}
            </p>
          </div>
        </header>

        <section aria-label="Totals" className="grid grid-cols-2 gap-3">
          <StatTile
            label="Episodes watched"
            value={number.format(stats.episodesWatched)}
          />
          <StatTile
            label="Time watched"
            value={formatDuration(stats.minutesWatched)}
            hint="Estimated from each show's typical runtime"
          />
          <StatTile label="Shows" value={number.format(stats.shows.total)} />
          <StatTile
            label="Finished"
            value={number.format(stats.shows.completed)}
            hint="Ended shows you've watched every episode of"
          />
        </section>

        <ActivityChart monthly={stats.monthly} locale={locale} />

        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Library</h2>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["active", "Watching", stats.shows.active],
                ["paused", "Paused", stats.shows.paused],
                ["abandoned", "Abandoned", stats.shows.abandoned],
              ] as const
            ).map(([status, label, value]) => (
              <Link
                key={status}
                to="/shows"
                search={{ status }}
                className="rounded-2xl bg-muted/60 px-3 py-3 transition hover:bg-muted"
              >
                <p className="text-xl font-semibold tabular-nums">
                  {number.format(value)}
                </p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </Link>
            ))}
          </div>
        </section>

        {stats.topShows.length ? (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Most watched</h2>
            <ol className="space-y-2">
              {stats.topShows.map((show, i) => (
                <li key={show.id}>
                  <Link
                    to="/shows/$id"
                    params={{ id: String(show.id) }}
                    className="flex items-center gap-3 rounded-xl p-1 transition hover:bg-muted/60"
                  >
                    <span className="w-5 text-center text-sm tabular-nums text-muted-foreground">
                      {i + 1}
                    </span>
                    {show.posterPath ? (
                      <Image
                        loader={imageLoader}
                        src={show.posterPath}
                        alt=""
                        width={32}
                        height={48}
                        className="h-12 w-8 shrink-0 rounded-md object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                        <TvIcon className="size-4 text-muted-foreground" />
                      </div>
                    )}
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {show.name}
                    </span>
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {number.format(show.episodes)} eps
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {stats.topGenres.length ? (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Favourite genres</h2>
            <ul className="flex flex-wrap gap-2">
              {stats.topGenres.map((g) => (
                <li
                  key={g.name}
                  className="rounded-full bg-muted/60 px-3 py-1.5 text-sm"
                >
                  {g.name}
                  <span className="ml-1.5 tabular-nums text-muted-foreground">
                    {g.shows}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Settings</h2>
          <div className="divide-y divide-border/60 rounded-2xl bg-muted/40">
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-sm">Theme</span>
              <ModeToggle />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="min-w-0 truncate text-sm text-muted-foreground">
                {email}
              </span>
              <SignOutButton variant="outline" className="rounded-full">
                Sign out
              </SignOutButton>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl bg-muted/60 p-4" title={hint}>
      <p className="text-2xl font-semibold tabular-nums tracking-tight">
        {value}
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

/** Episodes per month for the last year: one series, so one hue and no legend. */
function ActivityChart({
  monthly,
  locale,
}: {
  monthly: ProfileStats["monthly"];
  locale: string;
}) {
  const max = Math.max(1, ...monthly.map((m) => m.episodes));
  const total = monthly.reduce((sum, m) => sum + m.episodes, 0);
  const short = new Intl.DateTimeFormat(locale, {
    month: "narrow",
    timeZone: "UTC",
  });
  const long = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">Episodes per month</h2>
        <p className="text-xs tabular-nums text-muted-foreground">
          {total} in the last 12 months
        </p>
      </div>
      <div className="rounded-2xl bg-muted/40 p-4">
        <ol className="flex h-32 items-end gap-0.5 border-b border-border">
          {monthly.map((m) => {
            const date = new Date(`${m.month}-01T00:00:00Z`);
            const label = `${long.format(date)}: ${m.episodes} episode${m.episodes === 1 ? "" : "s"}`;
            return (
              <li
                key={m.month}
                className="group relative flex h-full flex-1 items-end"
                title={label}
                aria-label={label}
              >
                <div
                  className="w-full rounded-t-[4px] bg-accent transition-opacity group-hover:opacity-80"
                  style={{
                    height: m.episodes ? `${(m.episodes / max) * 100}%` : 0,
                  }}
                />
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-sm group-hover:block">
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
        <ol className="mt-1.5 flex gap-0.5" aria-hidden>
          {monthly.map((m) => (
            <li
              key={m.month}
              className="flex-1 text-center text-[10px] text-muted-foreground"
            >
              {short.format(new Date(`${m.month}-01T00:00:00Z`))}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
