import { Link, createFileRoute, redirect } from "@tanstack/react-router";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  CheckIcon,
  LibraryIcon,
  ListChecksIcon,
  TvIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/theme-toggle";
import { getSession } from "@/lib/actions";

export const Route = createFileRoute("/")({
  // Signed-in visitors go straight to their watchlist.
  beforeLoad: async () => {
    if (await getSession()) {
      throw redirect({ to: "/watch-list", search: { tab: "up-next" } });
    }
  },
  component: Home,
});

const features = [
  {
    icon: ListChecksIcon,
    title: "Up next",
    body: "The next episode of every show you're watching, one tap to tick off.",
  },
  {
    icon: CalendarDaysIcon,
    title: "Upcoming",
    body: "A calendar of new episodes from the shows you follow.",
  },
  {
    icon: LibraryIcon,
    title: "Library & stats",
    body: "Everything you've watched, how far through you are, and how many hours it took.",
  },
];

function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4 md:px-6">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-full bg-accent text-background">
            <TvIcon className="size-4" />
          </span>
          TV4Me
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <ModeToggle />
          <Button asChild variant="ghost" className="rounded-full">
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pb-16 pt-10 md:px-6 md:pt-20 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-6">
            <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
              Never lose your place in a show.
            </h1>
            <p className="max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              TV4Me keeps track of every episode you watch, shows you what&apos;s
              up next, and tells you when new ones air.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-full bg-accent px-6 text-background hover:bg-accent/90"
              >
                <Link to="/signup">
                  Get started — it&apos;s free
                  <ArrowRightIcon className="size-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="h-12 rounded-full px-6"
              >
                <Link to="/login">I already have an account</Link>
              </Button>
            </div>
          </div>

          <UpNextPreview />
        </section>

        <section className="border-t border-border/60">
          <ul className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 md:grid-cols-3 md:px-6">
            {features.map((f) => (
              <li key={f.title} className="space-y-2">
                <span className="flex size-10 items-center justify-center rounded-full bg-accent/15 text-accent">
                  <f.icon className="size-5" />
                </span>
                <h2 className="pt-1 font-semibold">{f.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {f.body}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 text-xs text-muted-foreground md:px-6">
          Show data and images from TMDB. This product uses the TMDB API but is
          not endorsed or certified by TMDB.
        </div>
      </footer>
    </div>
  );
}

/** A static illustration of the Up next list, with made-up shows. */
const previewRows = [
  {
    show: "Northbound",
    code: "S02 E05",
    title: "The Long Way Round",
    progress: 72,
    hue: 152,
    watched: true,
  },
  {
    show: "Glass Harbour",
    code: "S01 E03",
    title: "Low Tide",
    progress: 30,
    hue: 230,
    watched: false,
  },
  {
    show: "The Night Shift Club",
    code: "S04 E11",
    title: "Last Orders",
    progress: 91,
    hue: 30,
    watched: false,
  },
];

function UpNextPreview() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-accent/10 blur-2xl" />
      <div className="space-y-4 rounded-[2rem] border border-border/60 bg-card p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <p className="text-lg font-semibold">Up next</p>
          <p className="text-xs text-muted-foreground">3 shows</p>
        </div>
        {previewRows.map((row) => (
          <div key={row.show} className="space-y-3 border-t border-border/60 pt-4">
            <div className="flex items-center gap-3">
              <div
                className="h-11 w-8 shrink-0 rounded-md"
                style={{
                  background: `linear-gradient(160deg, oklch(0.7 0.12 ${row.hue}), oklch(0.35 0.08 ${row.hue}))`,
                }}
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-sm font-semibold">{row.show}</p>
                <div className="h-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-foreground/80"
                    style={{ width: `${row.progress}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div
                className="aspect-video w-24 shrink-0 rounded-lg"
                style={{
                  background: `linear-gradient(120deg, oklch(0.55 0.1 ${row.hue}), oklch(0.25 0.05 ${row.hue + 40}))`,
                }}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs tabular-nums text-muted-foreground">
                  {row.code}
                </p>
                <p className="truncate text-sm font-medium">{row.title}</p>
              </div>
              <span
                className={
                  row.watched
                    ? "flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-background"
                    : "flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-border text-muted-foreground/40"
                }
              >
                <CheckIcon className="size-4" />
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
