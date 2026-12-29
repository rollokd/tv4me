import {
  markWatchedEpisodes,
  setUserShowStatus,
  setEpisodeWatched,
} from "@/lib/actions";
import type { SeriesWithWatchedKeys } from "@/lib/library-service";
import type { EpisodeWatchTarget, ShowStatus } from "@/lib/shows";
import {
  type TmdbEpisode,
  tmdbShowDetailsQueryOptions,
} from "@/queries/tmdb/show-details";
import { useMemo, useState, useTransition } from "react";
import Image from "@/components/tmdb-image";
import { episodeCode, imageLoader } from "@/lib/client-utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import clsx from "clsx";
import { CircleCheckIcon } from "@/components/ui/circle-check";
import { LoaderCircleIcon as AnimatedLoaderCircleIcon } from "@/components/ui/loader-circle";
import {
  ArrowLeftIcon,
  BanIcon,
  ChevronRightIcon,
  CirclePauseIcon,
  PlayIcon,
  TvIcon,
} from "lucide-react";
import { showProgress } from "@/lib/tmdb-airing";
import { Link } from "@tanstack/react-router";
import { useRefreshUserData } from "@/queries/users/refresh";
import { useQuery } from "@tanstack/react-query";
import EpisodeDetailDialog from "./episode-detail-dialog";
import EpisodeSeasonsAccordion from "./episode-seasons-accordion";

type WatchPreviousPrompt = {
  episode: TmdbEpisode;
  previousEpisodes: TmdbEpisode[];
};

function episodeKey(episode: EpisodeWatchTarget) {
  return `${episode.seasonNumber}:${episode.episodeNumber}`;
}

function episodeTarget(episode: TmdbEpisode): EpisodeWatchTarget {
  return {
    seasonNumber: episode.season_number,
    episodeNumber: episode.episode_number,
  };
}

function isEarlierEpisode(episode: TmdbEpisode, target: TmdbEpisode) {
  if (episode.season_number !== target.season_number) {
    return episode.season_number < target.season_number;
  }

  return episode.episode_number < target.episode_number;
}

function EpisodeList({
  currShow,
  selectedSeries,
  showMobileBackButton = false,
}: {
  currShow: number | null;
  selectedSeries: SeriesWithWatchedKeys | undefined;
  showMobileBackButton?: boolean;
}) {
  const refreshUserData = useRefreshUserData();
  // Captured once per mount so render stays pure (react-hooks/purity).
  const [now] = useState(() => Date.now());
  const [isStatusPending, startStatusTransition] = useTransition();
  const [episodeDetailTarget, setEpisodeDetailTarget] =
    useState<TmdbEpisode | null>(null);
  const [pendingWatchedKeys, setPendingWatchedKeys] = useState<string[]>([]);
  const [watchPreviousPrompt, setWatchPreviousPrompt] =
    useState<WatchPreviousPrompt | null>(null);
  const [optimisticWatchedByShow, setOptimisticWatchedByShow] = useState<
    Record<number, string[]>
  >({});
  const episodeQuery = useQuery(
    tmdbShowDetailsQueryOptions(currShow ?? 0, currShow !== null),
  );

  const watchedKeys = useMemo(
    () =>
      currShow !== null
        ? (optimisticWatchedByShow[currShow] ??
          selectedSeries?.watchedEpisodeKeys ??
          [])
        : [],
    [currShow, optimisticWatchedByShow, selectedSeries?.watchedEpisodeKeys],
  );

  const watchedSet = useMemo(() => new Set(watchedKeys), [watchedKeys]);
  const pendingWatchedSet = useMemo(
    () => new Set(pendingWatchedKeys),
    [pendingWatchedKeys],
  );

  const filteredEpisodes = useMemo(
    () =>
      episodeQuery.data?.series.seasons
        ?.flatMap((season) => season.episodes ?? [])
        .filter((episode) => episode.air_date) ?? [],
    [episodeQuery.data],
  );

  const seasonsOrdered = useMemo(() => {
    const map = new Map<number, TmdbEpisode[]>();
    for (const ep of filteredEpisodes) {
      const list = map.get(ep.season_number) ?? [];
      list.push(ep);
      map.set(ep.season_number, list);
    }
    return [...map.entries()]
      .filter(([sn]) => sn > 0)
      .map(
        ([seasonNumber, seasonEpisodes]) =>
          [
            seasonNumber,
            [...seasonEpisodes].sort(
              (a, b) => a.episode_number - b.episode_number,
            ),
          ] as const,
      )
      .sort((a, b) => a[0] - b[0]);
  }, [filteredEpisodes]);

  // First aired episode you haven't watched, in viewing order.
  const nextUp = useMemo(() => {
    for (const [, episodes] of seasonsOrdered) {
      for (const episode of episodes) {
        if (new Date(episode.air_date).getTime() > now) return null;
        if (!watchedSet.has(episodeKey(episodeTarget(episode)))) return episode;
      }
    }
    return null;
  }, [seasonsOrdered, watchedSet, now]);

  // Open the season you're up to (or the latest one once you're caught up).
  // Only read when the accordion mounts, so later marks don't move it.
  const defaultSeasonAccordionValue = useMemo(() => {
    const season = nextUp?.season_number ?? seasonsOrdered.at(-1)?.[0];
    return season !== undefined ? [`season-${season}`] : [];
  }, [nextUp, seasonsOrdered]);

  const episodeDialogKey = episodeDetailTarget
    ? `${episodeDetailTarget.season_number}:${episodeDetailTarget.episode_number}`
    : null;
  const episodeDialogWatched = episodeDialogKey
    ? watchedSet.has(episodeDialogKey)
    : false;
  const episodeDialogUnaired = episodeDetailTarget?.air_date
    ? new Date(episodeDetailTarget.air_date).getTime() > now
    : false;
  const episodeDialogPending = episodeDialogKey
    ? pendingWatchedSet.has(episodeDialogKey)
    : false;

  async function markEpisodesAsWatched(episodes: TmdbEpisode[]) {
    if (!currShow) return;

    const targets = episodes.map(episodeTarget);
    const targetKeys = targets.map(episodeKey);
    const snapshot = [...watchedKeys];
    const next = Array.from(new Set([...watchedKeys, ...targetKeys]));

    setPendingWatchedKeys(targetKeys);
    setOptimisticWatchedByShow((current) => ({
      ...current,
      [currShow]: next,
    }));

    try {
      await markWatchedEpisodes({
        data: { showId: currShow, episodes: targets, watchthrough: 0 },
      });
      void refreshUserData();
    } catch (error) {
      setOptimisticWatchedByShow((current) => ({
        ...current,
        [currShow]: snapshot,
      }));
      console.error("Failed to update watched list", error);
    } finally {
      setPendingWatchedKeys([]);
      setWatchPreviousPrompt(null);
    }
  }

  async function unmarkEpisodeAsWatched(episode: TmdbEpisode) {
    if (!currShow) return;

    const target = episodeTarget(episode);
    const key = episodeKey(target);
    const snapshot = [...watchedKeys];
    const next = watchedKeys.filter((watchedKey) => watchedKey !== key);

    setPendingWatchedKeys([key]);
    setOptimisticWatchedByShow((current) => ({
      ...current,
      [currShow]: next,
    }));

    try {
      await setEpisodeWatched({
        data: {
          showId: currShow,
          seasonNumber: target.seasonNumber,
          episodeNumber: target.episodeNumber,
          watched: false,
          watchthrough: 0,
        },
      });
      void refreshUserData();
    } catch (error) {
      setOptimisticWatchedByShow((current) => ({
        ...current,
        [currShow]: snapshot,
      }));
      console.error("Failed to update watched list", error);
    } finally {
      setPendingWatchedKeys([]);
    }
  }

  function previousUnwatchedEpisodesFor(episode: TmdbEpisode) {
    return filteredEpisodes.filter((candidate) => {
      if (candidate.season_number <= 0) {
        return false;
      }

      const airDate = candidate.air_date
        ? new Date(candidate.air_date).getTime()
        : Number.POSITIVE_INFINITY;

      if (airDate > Date.now()) {
        return false;
      }

      return (
        isEarlierEpisode(candidate, episode) &&
        !watchedSet.has(episodeKey(episodeTarget(candidate)))
      );
    });
  }

  function handleWatchedClick(
    e: React.MouseEvent<HTMLButtonElement>,
    episode: TmdbEpisode,
  ) {
    e.preventDefault();
    e.stopPropagation();

    if (!currShow || pendingWatchedKeys.length > 0) return;

    const key = episodeKey(episodeTarget(episode));
    const wasWatched = watchedSet.has(key);

    if (wasWatched) {
      void unmarkEpisodeAsWatched(episode);
      return;
    }

    const previousEpisodes = previousUnwatchedEpisodesFor(episode);
    if (previousEpisodes.length > 0) {
      setEpisodeDetailTarget(null);
      setWatchPreviousPrompt({ episode, previousEpisodes });
      return;
    }

    void markEpisodesAsWatched([episode]);
  }

  function handleStatusClick(status: ShowStatus) {
    if (!currShow) {
      return;
    }

    startStatusTransition(async () => {
      const response = await setUserShowStatus({
        data: { showId: currShow, status },
      });
      if (response === "successful") {
        void refreshUserData();
      }
    });
  }

  if (!currShow || !selectedSeries) {
    return null;
  }

  const progress = showProgress({
    ...selectedSeries,
    watchedEpisodeKeys: watchedKeys,
  });
  const meta = [
    selectedSeries.first_air_date?.slice(0, 4),
    selectedSeries.status,
    selectedSeries.genres
      ?.slice(0, 2)
      .map((g) => g.name)
      .join(", "),
  ].filter(Boolean);

  return (
    <>
      <div className="pb-12">
        <div className="relative aspect-video max-h-[50vh] w-full overflow-hidden bg-muted md:aspect-[21/9]">
          {selectedSeries.backdrop_path ? (
            <Image
              loader={imageLoader}
              src={selectedSeries.backdrop_path}
              alt=""
              width={1280}
              height={720}
              priority
              className="size-full object-cover"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
          {showMobileBackButton ? (
            <Link
              to="/shows"
              className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-background/75 px-3 py-1.5 text-sm font-medium backdrop-blur-md transition hover:bg-background md:left-6 md:top-5"
            >
              <ArrowLeftIcon className="size-4" />
              Library
            </Link>
          ) : null}
        </div>

        <div className="relative mx-auto -mt-20 w-full max-w-3xl space-y-6 px-4 md:-mt-28">
          <header className="flex items-end gap-4">
            {selectedSeries.poster_path ? (
              <Image
                loader={imageLoader}
                width={112}
                height={168}
                src={selectedSeries.poster_path}
                alt=""
                className="h-36 w-24 shrink-0 rounded-xl object-cover shadow-xl ring-1 ring-border/60 md:h-42 md:w-28"
              />
            ) : (
              <div className="flex h-36 w-24 shrink-0 items-center justify-center rounded-xl bg-muted shadow-xl md:h-42 md:w-28">
                <TvIcon className="size-6 text-muted-foreground" />
              </div>
            )}
            <div className="min-w-0 space-y-1 pb-1">
              <h1 className="text-balance text-2xl font-semibold leading-tight tracking-tight md:text-3xl">
                {selectedSeries.name}
              </h1>
              <p className="text-sm text-muted-foreground">
                {meta.join(" · ")}
              </p>
            </div>
          </header>

          {progress.aired > 0 ? (
            <div className="space-y-2">
              <div
                className="h-1.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={progress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${selectedSeries.name} progress`}
              >
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="font-medium tabular-nums text-foreground">
                  {progress.watched}
                </span>{" "}
                of <span className="tabular-nums">{progress.aired}</span>{" "}
                episodes watched
                {progress.left > 0 ? (
                  <>
                    {" "}
                    · <span className="tabular-nums">{progress.left}</span>{" "}
                    left
                  </>
                ) : null}
              </p>
            </div>
          ) : null}

          <div
            role="radiogroup"
            aria-label="Library status"
            className="grid grid-cols-3 gap-1 rounded-2xl bg-muted/60 p-1"
          >
            {(
              [
                ["active", "Watching", PlayIcon],
                ["paused", "Paused", CirclePauseIcon],
                ["abandoned", "Abandoned", BanIcon],
              ] as const
            ).map(([status, label, Icon]) => {
              const selected = selectedSeries.libraryStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={isStatusPending}
                  onClick={() => !selected && handleStatusClick(status)}
                  className={clsx(
                    "flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-sm font-medium transition disabled:opacity-60",
                    selected
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              );
            })}
          </div>

          {nextUp ? (
            <Link
              to="/episodes/$showId/$season/$episode"
              params={{
                showId: String(currShow),
                season: String(nextUp.season_number),
                episode: String(nextUp.episode_number),
              }}
              className="flex items-center gap-3 rounded-2xl bg-accent/10 p-3 transition hover:bg-accent/15"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-background">
                <PlayIcon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-accent">
                  {progress.watched === 0 ? "Start watching" : "Up next"} ·{" "}
                  {episodeCode(nextUp.season_number, nextUp.episode_number)}
                </span>
                <span className="block truncate font-medium">
                  {nextUp.name}
                </span>
              </span>
              <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          ) : null}

          {selectedSeries.overview ? (
            <p className="text-pretty leading-relaxed text-muted-foreground">
              {selectedSeries.overview}
            </p>
          ) : null}

          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Episodes</h2>
            {episodeQuery.isLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                <AnimatedLoaderCircleIcon className="animate-spin" size={20} />
                Loading episodes
              </div>
            ) : episodeQuery.error ? (
              <p className="py-12 text-center text-sm text-destructive">
                Couldn&apos;t load episodes.{" "}
                {episodeQuery.error instanceof Error
                  ? episodeQuery.error.message
                  : null}
              </p>
            ) : filteredEpisodes.length ? (
              <EpisodeSeasonsAccordion
                // Keyed by show, not by the up-next season: remounting when
                // that changes would close the seasons the user opened.
                key={currShow}
                seasonsOrdered={seasonsOrdered}
                defaultSeasonValue={defaultSeasonAccordionValue}
                watchedSet={watchedSet}
                pendingWatchedSet={pendingWatchedSet}
                focusEpisodeId={episodeDetailTarget?.id ?? null}
                onEpisodeOpen={setEpisodeDetailTarget}
                onWatchedClick={handleWatchedClick}
                watchActionsDisabled={pendingWatchedKeys.length > 0}
              />
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No episodes announced yet.
              </p>
            )}
          </section>
        </div>
      </div>

      <EpisodeDetailDialog
        open={episodeDetailTarget !== null}
        onOpenChange={(next) => {
          if (!next) setEpisodeDetailTarget(null);
        }}
        showId={currShow}
        listEpisode={episodeDetailTarget}
        isWatched={episodeDialogWatched}
        unaired={episodeDialogUnaired}
        isPending={episodeDialogPending}
        watchActionsDisabled={pendingWatchedKeys.length > 0}
        onWatchClick={(e) => {
          if (episodeDetailTarget) {
            handleWatchedClick(e, episodeDetailTarget);
          }
        }}
      />

      <AlertDialog
        open={watchPreviousPrompt !== null}
        onOpenChange={(open) => {
          if (!open) {
            setWatchPreviousPrompt(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="rounded-2xl bg-accent/10 text-accent">
              <CircleCheckIcon size={34} />
            </AlertDialogMedia>
            <AlertDialogTitle>Mark earlier episodes too?</AlertDialogTitle>
            <AlertDialogDescription className="leading-6">
              {watchPreviousPrompt ? (
                <>
                  There{" "}
                  {watchPreviousPrompt.previousEpisodes.length === 1
                    ? "is"
                    : "are"}{" "}
                  {watchPreviousPrompt.previousEpisodes.length} earlier
                  unwatched{" "}
                  {watchPreviousPrompt.previousEpisodes.length === 1
                    ? "episode"
                    : "episodes"}
                  . Mark them watched with this episode?
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="outline"
              onClick={() => {
                if (!watchPreviousPrompt) return;
                void markEpisodesAsWatched([watchPreviousPrompt.episode]);
              }}
            >
              Just this episode
            </AlertDialogAction>
            <AlertDialogAction
              onClick={() => {
                if (!watchPreviousPrompt) return;
                void markEpisodesAsWatched([
                  ...watchPreviousPrompt.previousEpisodes,
                  watchPreviousPrompt.episode,
                ]);
              }}
            >
              Mark previous too
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default EpisodeList;
