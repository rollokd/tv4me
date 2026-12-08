import { useState } from "react";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftIcon,
  CalendarDaysIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  Loader2Icon,
  StarIcon,
  UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import Image from "@/components/tmdb-image";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { updateWatchedEp } from "@/lib/actions";
import { episodeCode, imageLoader, usePrettyDate } from "@/lib/client-utils";
import type { EpisodeNeighbour, EpisodePage } from "@/lib/episode-page";
import { episodePageKeys } from "@/queries/tmdb/episode-page";
import { watchlistKeys } from "@/queries/users/watchlist";

type Person = { name: string; role: string | null; profilePath: string | null };

/** Crew grouped so the most recognisable jobs come first. */
const JOB_ORDER = [
  "Director",
  "Writer",
  "Teleplay",
  "Story",
  "Screenplay",
  "Director of Photography",
  "Editor",
  "Original Music Composer",
];

function crewPeople(crew: EpisodePage["episode"]["crew"]): Person[] {
  const seen = new Set<string>();
  const people: Person[] = [];
  for (const c of crew ?? []) {
    if (!c.name) continue;
    const key = `${c.name}:${c.job}`;
    if (seen.has(key)) continue;
    seen.add(key);
    people.push({
      name: c.name,
      role: c.job ?? null,
      profilePath: c.profile_path ?? null,
    });
  }
  const rank = (job: string | null) => {
    const i = job ? JOB_ORDER.indexOf(job) : -1;
    return i === -1 ? JOB_ORDER.length : i;
  };
  return people.sort((a, b) => rank(a.role) - rank(b.role));
}

function castPeople(guests: EpisodePage["episode"]["guest_stars"]): Person[] {
  return (guests ?? [])
    .filter((g) => g.name)
    .map((g) => ({
      name: g.name!,
      role: g.character || null,
      profilePath: g.profile_path ?? null,
    }));
}

export default function EpisodePageView({ data }: { data: EpisodePage }) {
  const { show, episode } = data;
  const prettyDate = usePrettyDate();
  // Captured once so render stays pure.
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const unaired = !episode.air_date || episode.air_date > today;
  const toggle = useToggleWatched(data);

  const heroPath = episode.still_path ?? show.backdropPath;
  const code = episodeCode(episode.season_number, episode.episode_number);
  const cast = castPeople(episode.guest_stars);
  const crew = crewPeople(episode.crew);

  return (
    <div>
      <article className="mx-auto w-full max-w-3xl pb-28 md:px-4 md:pt-6">
        <div className="relative aspect-video w-full overflow-hidden bg-muted md:rounded-2xl">
          {heroPath ? (
            <Image
              loader={imageLoader}
              src={heroPath}
              alt=""
              width={780}
              height={439}
              priority
              className="size-full object-cover"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-transparent" />
          <Link
            to="/shows/$id"
            params={{ id: String(show.id) }}
            className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-background/75 px-3 py-1.5 text-sm font-medium backdrop-blur-md transition hover:bg-background"
          >
            <ArrowLeftIcon className="size-4" />
            {show.name}
          </Link>
        </div>

        <div className="-mt-10 relative space-y-5 px-4 md:-mt-14 md:px-6">
          <header className="space-y-2">
            <p className="text-sm font-medium tabular-nums text-accent">
              {code}
            </p>
            <h1 className="text-balance text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
              {episode.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {episode.air_date ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDaysIcon className="size-4" />
                  {prettyDate(episode.air_date)}
                </span>
              ) : null}
              {episode.runtime ? (
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon className="size-4" />
                  {episode.runtime} min
                </span>
              ) : null}
              {episode.vote_average ? (
                <span className="inline-flex items-center gap-1.5">
                  <StarIcon className="size-4" />
                  {episode.vote_average.toFixed(1)}
                </span>
              ) : null}
            </div>
          </header>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => toggle.mutate()}
              disabled={unaired || !data.inLibrary || toggle.isPending}
              className={clsx(
                "flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition sm:w-auto sm:px-8",
                "disabled:cursor-not-allowed disabled:opacity-50",
                data.watched
                  ? "bg-accent/15 text-accent hover:bg-accent/25"
                  : "bg-accent text-background hover:bg-accent/90",
              )}
            >
              {toggle.isPending ? (
                <Loader2Icon className="size-5 animate-spin" />
              ) : (
                <CheckIcon className="size-5" />
              )}
              {data.watched ? "Watched" : "Mark watched"}
            </button>
            {!data.inLibrary ? (
              <p className="text-xs text-muted-foreground">
                Add {show.name} to your library to track this episode.
              </p>
            ) : unaired ? (
              <p className="text-xs text-muted-foreground">
                You can mark it watched once it airs.
              </p>
            ) : data.watched ? (
              <p className="text-xs text-muted-foreground">
                Tap again to mark it unwatched.
              </p>
            ) : null}
          </div>

          <p className="text-pretty leading-relaxed text-muted-foreground">
            {episode.overview?.trim() || "No synopsis available yet."}
          </p>

          {cast.length || crew.length ? (
            <Tabs defaultValue={cast.length ? "cast" : "crew"} className="pt-2">
              <TabsList className="w-full sm:w-auto">
                <TabsTrigger value="cast" disabled={!cast.length}>
                  Guest cast
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {cast.length}
                  </span>
                </TabsTrigger>
                <TabsTrigger value="crew" disabled={!crew.length}>
                  Crew
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {crew.length}
                  </span>
                </TabsTrigger>
              </TabsList>
              <TabsContent value="cast">
                <PeopleGrid people={cast} />
              </TabsContent>
              <TabsContent value="crew">
                <PeopleGrid people={crew} />
              </TabsContent>
            </Tabs>
          ) : null}
        </div>
      </article>

      <EpisodeStepper
        showId={show.id}
        previous={data.previous}
        next={data.next}
      />
    </div>
  );
}

function PeopleGrid({ people }: { people: Person[] }) {
  return (
    <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
      {people.map((p, i) => (
        <li key={`${p.name}-${p.role}-${i}`} className="flex items-center gap-3">
          <div className="size-11 shrink-0 overflow-hidden rounded-full bg-muted">
            {p.profilePath ? (
              <Image
                loader={imageLoader}
                src={p.profilePath}
                alt=""
                width={48}
                height={48}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <UserIcon className="size-5 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{p.name}</p>
            {p.role ? (
              <p className="truncate text-xs text-muted-foreground">{p.role}</p>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Floating previous / next pill, like flipping through episodes in a native app. */
function EpisodeStepper({
  showId,
  previous,
  next,
}: {
  showId: number;
  previous: EpisodeNeighbour | null;
  next: EpisodeNeighbour | null;
}) {
  if (!previous && !next) return null;
  return (
    <nav
      aria-label="Episodes"
      // Drops down when the mobile tab bar slides away (see useHideOnScroll).
      className="pointer-events-none sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-4 transition-[bottom] duration-200 ease-out max-md:in-data-[tabbar=hidden]:bottom-[calc(1rem+env(safe-area-inset-bottom))] md:bottom-4"
    >
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-border/60 bg-background/90 p-1 shadow-lg backdrop-blur-xl">
        <StepLink showId={showId} target={previous} direction="previous" />
        <span className="h-5 w-px bg-border" aria-hidden />
        <StepLink showId={showId} target={next} direction="next" />
      </div>
    </nav>
  );
}

function StepLink({
  showId,
  target,
  direction,
}: {
  showId: number;
  target: EpisodeNeighbour | null;
  direction: "previous" | "next";
}) {
  const className =
    "inline-flex h-10 items-center gap-1 rounded-full px-4 text-sm font-medium tabular-nums transition";
  const label = direction === "previous" ? "Previous" : "Next";
  if (!target) {
    return (
      <span className={clsx(className, "text-muted-foreground/50")}>
        {direction === "previous" ? <ChevronLeftIcon className="size-4" /> : null}
        {label}
        {direction === "next" ? <ChevronRightIcon className="size-4" /> : null}
      </span>
    );
  }
  const code = episodeCode(target.seasonNumber, target.episodeNumber);
  return (
    <Link
      to="/episodes/$showId/$season/$episode"
      params={{
        showId: String(showId),
        season: String(target.seasonNumber),
        episode: String(target.episodeNumber),
      }}
      aria-label={`${label} episode, ${code}`}
      className={clsx(className, "hover:bg-muted")}
    >
      {direction === "previous" ? <ChevronLeftIcon className="size-4" /> : null}
      {code}
      {direction === "next" ? <ChevronRightIcon className="size-4" /> : null}
    </Link>
  );
}

function useToggleWatched(data: EpisodePage) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () =>
      updateWatchedEp({
        data: {
          showId: data.show.id,
          seasonNumber: data.episode.season_number,
          episodeNumber: data.episode.episode_number,
        },
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: episodePageKeys.all }),
        queryClient.invalidateQueries({ queryKey: watchlistKeys.all }),
      ]);
      void router.invalidate();
      // Offer to move on when an episode is newly marked watched.
      if (!data.watched && data.next) {
        const next = data.next;
        toast.success("Marked watched", {
          action: {
            label: `Next: ${episodeCode(next.seasonNumber, next.episodeNumber)}`,
            onClick: () =>
              void navigate({
                to: "/episodes/$showId/$season/$episode",
                params: {
                  showId: String(data.show.id),
                  season: String(next.seasonNumber),
                  episode: String(next.episodeNumber),
                },
              }),
          },
        });
      }
    },
    onError: () => toast.error("Couldn't update this episode"),
  });
}
