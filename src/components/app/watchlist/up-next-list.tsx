import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckIcon, Loader2Icon, SparklesIcon, TvIcon } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import Image from "@/components/tmdb-image";
import { setEpisodeWatched } from "@/lib/actions";
import { episodeCode, imageLoader } from "@/lib/client-utils";
import type { UpNextItem } from "@/lib/watchlist";
import { watchlistKeys } from "@/queries/users/watchlist";

export default function UpNextList({ items }: { items: UpNextItem[] }) {
  const markWatched = useMarkWatched();

  return (
    <ul className="divide-y divide-border/60">
      {items.map((item) => (
        <UpNextRow
          key={item.showId}
          item={item}
          pending={markWatched.isPendingFor(item.showId)}
          onWatched={() => markWatched.mutate(item)}
        />
      ))}
    </ul>
  );
}

/** Marks an up-next episode watched, then refreshes the watchlist so the
 *  row advances to the following episode. Tracks pending rows by show, so a
 *  tap on one row doesn't clear another row's spinner mid-request. */
function useMarkWatched() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [pending, setPending] = useState<ReadonlySet<number>>(new Set());
  const update = (showId: number, add: boolean) =>
    setPending((current) => {
      const next = new Set(current);
      if (add) next.add(showId);
      else next.delete(showId);
      return next;
    });

  const mutation = useMutation({
    mutationFn: (item: UpNextItem) =>
      setEpisodeWatched({
        data: {
          showId: item.showId,
          seasonNumber: item.next.seasonNumber,
          episodeNumber: item.next.episodeNumber,
          watched: true,
        },
      }),
    onMutate: (item) => update(item.showId, true),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: watchlistKeys.all });
      // The library route caches watched episodes too.
      void router.invalidate();
    },
    onError: () => toast.error("Couldn't mark that episode watched"),
    // Cleared only after the refetch above, so the row can't be tapped again
    // while it still shows the episode that was just marked.
    onSettled: (_data, _error, item) => update(item.showId, false),
  });
  return {
    mutate: (item: UpNextItem) => {
      if (!pending.has(item.showId)) mutation.mutate(item);
    },
    isPendingFor: (showId: number) => pending.has(showId),
  };
}

function UpNextRow({
  item,
  pending,
  onWatched,
}: {
  item: UpNextItem;
  pending: boolean;
  onWatched: () => void;
}) {
  const percent =
    item.aired > 0 ? Math.floor((item.watched / item.aired) * 100) : 0;
  const code = episodeCode(item.next.seasonNumber, item.next.episodeNumber);

  return (
    <li className="py-4 first:pt-0">
      <Link
        to="/shows/$id"
        params={{ id: String(item.showId) }}
        className="group flex items-center gap-3 rounded-lg"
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
          <div className="flex h-14 w-[38px] shrink-0 items-center justify-center rounded-md bg-muted">
            <TvIcon className="size-4 text-muted-foreground" />
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <p className="truncate font-semibold group-hover:underline">
            {item.name}
            {item.year ? (
              <span className="ml-2 font-normal text-muted-foreground">
                {item.year}
              </span>
            ) : null}
          </p>
          <div className="flex items-center gap-3">
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${item.name} progress`}
            >
              <div
                className="h-full rounded-full bg-foreground/85"
                style={{ width: `${percent}%` }}
              />
            </div>
            <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">
              {percent}%
            </span>
          </div>
        </div>
      </Link>

      <div className="mt-3 flex items-center gap-3">
        <Link
          to="/episodes/$showId/$season/$episode"
          params={{
            showId: String(item.showId),
            season: String(item.next.seasonNumber),
            episode: String(item.next.episodeNumber),
          }}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left transition hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <div className="aspect-video w-32 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-40">
            {item.next.stillPath ? (
              <Image
                loader={imageLoader}
                src={item.next.stillPath}
                alt=""
                width={160}
                height={90}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <TvIcon className="size-5 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <span className="tabular-nums">{code}</span>
              {item.isNew ? (
                <>
                  <span aria-hidden>·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-accent">
                    <SparklesIcon className="size-3" />
                    New
                  </span>
                </>
              ) : null}
            </p>
            <p className="line-clamp-2 font-medium leading-snug">
              {item.next.name ?? "Untitled episode"}
            </p>
            {item.remaining > 0 ? (
              <p className="text-xs text-muted-foreground">
                +{item.remaining} more after this
              </p>
            ) : null}
          </div>
        </Link>

        <button
          type="button"
          onClick={onWatched}
          disabled={pending}
          aria-label={`Mark ${item.name} ${code} watched`}
          className={clsx(
            "group/check flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-border text-muted-foreground transition",
            "hover:border-accent hover:bg-accent/10 hover:text-accent focus-visible:outline-2 focus-visible:outline-ring",
            pending && "border-accent text-accent",
          )}
        >
          {pending ? (
            <Loader2Icon className="size-5 animate-spin" />
          ) : (
            <CheckIcon className="size-5 opacity-30 transition group-hover/check:opacity-100" />
          )}
        </button>
      </div>
    </li>
  );
}
