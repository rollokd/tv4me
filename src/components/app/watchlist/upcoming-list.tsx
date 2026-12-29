import { Link } from "@tanstack/react-router";
import { TvIcon } from "lucide-react";
import Image from "@/components/tmdb-image";
import { episodeCode, imageLoader, useLocale } from "@/lib/client-utils";
import type { UpcomingItem } from "@/lib/watchlist";

type DayGroup = { date: string; items: UpcomingItem[] };
type MonthGroup = { month: string; days: DayGroup[] };

/** Items arrive sorted by air date; bucket them by month, then by day. */
function groupByMonthAndDay(items: UpcomingItem[]): MonthGroup[] {
  const months: MonthGroup[] = [];
  for (const item of items) {
    const date = item.episode.airDate!;
    const month = date.slice(0, 7);
    let m = months.at(-1);
    if (!m || m.month !== month) {
      m = { month, days: [] };
      months.push(m);
    }
    let d = m.days.at(-1);
    if (!d || d.date !== date) {
      d = { date, items: [] };
      m.days.push(d);
    }
    d.items.push(item);
  }
  return months;
}

export default function UpcomingList({ items }: { items: UpcomingItem[] }) {
  const locale = useLocale();
  // TMDB dates have no time; format in UTC so the day never shifts.
  const monthFmt = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const weekdayFmt = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    timeZone: "UTC",
  });
  const dayFmt = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="space-y-8">
      {groupByMonthAndDay(items).map((month) => (
        <section key={month.month} aria-label={monthFmt.format(new Date(`${month.month}-01`))}>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">
            {monthFmt.format(new Date(`${month.month}-01`))}
          </h2>
          <ol className="space-y-4">
            {month.days.map((day) => {
              const date = new Date(day.date);
              return (
                <li key={day.date} className="flex gap-4">
                  <div className="w-10 shrink-0 pt-2 text-center">
                    <p className="text-xs text-muted-foreground">
                      {weekdayFmt.format(date)}
                    </p>
                    <p className="text-2xl font-semibold tabular-nums leading-tight">
                      {dayFmt.format(date)}
                    </p>
                  </div>
                  <ul className="min-w-0 flex-1 space-y-2">
                    {day.items.map((item) => (
                      <li key={item.showId}>
                        <Link
                          to="/episodes/$showId/$season/$episode"
                          params={{
                            showId: String(item.showId),
                            season: String(item.episode.seasonNumber),
                            episode: String(item.episode.episodeNumber),
                          }}
                          className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3 transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          {item.posterPath ? (
                            <Image
                              loader={imageLoader}
                              src={item.posterPath}
                              alt=""
                              width={40}
                              height={60}
                              className="h-14 w-[38px] shrink-0 rounded-md object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-[38px] shrink-0 items-center justify-center rounded-md bg-background">
                              <TvIcon className="size-4 text-muted-foreground" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold">
                              {item.showName}
                            </p>
                            <p className="truncate text-sm text-muted-foreground">
                              <span className="tabular-nums">
                                {episodeCode(
                                  item.episode.seasonNumber,
                                  item.episode.episodeNumber,
                                )}
                              </span>
                              {item.episode.name ? ` · ${item.episode.name}` : null}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
