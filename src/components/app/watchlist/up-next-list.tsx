import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckIcon, Loader2Icon, SparklesIcon, TvIcon } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import Image from "@/components/tmdb-image";
import { updateWatchedEp } from "@/lib/actions";
import { episodeCode, imageLoader } from "@/lib/client-utils";
import type { UpNextItem } from "@/lib/watchlist";
import { watchlistKeys } from "@/queries/users/watchlist";
import EpisodeDetailDialog from "@/components/app/shows/episode-detail-dialog";

export default function UpNextList({ items }: { items: UpNextItem[] }) {
  const [openItem, setOpenItem] = useState<UpNextItem | null>(null);
  const markWatched = useMarkWatched();

  return (
    <>
      <ul className="divide-y divide-border/60">
        {items.map((item) => (
          <UpNextRow
            key={item.showId}
            item={item}
            pending={markWatched.isPendingFor(item.showId)}
            onOpen={() => setOpenItem(item)}
            onWatched={() => markWatched.mutate(item)}
          />
        ))}
      </ul>

      <EpisodeDetailDialog
        open={openItem !== null}
        onOpenChange={(open) => !open && setOpenItem(null)}
        showId={openItem?.showId ?? 0}
        listEpisode={
          openItem
            ? {
                id: 0,
                name: openItem.next.name ?? "",
                overview: "",
                air_date: openItem.next.airDate ?? "",
                season_number: openItem.next.seasonNumber,
                episode_number: openItem.next.episodeNumber,
              }
            : null
        }
        isWatched={false}
        unaired={false}
        isPending={openItem ? markWatched.isPendingFor(openItem.showId) : false}
        watchActionsDisabled={false}
        onWatchClick={() => {
          if (!openItem) return;
          markWatched.mutate(openItem, { onSuccess: () => setOpenItem(null) });
        }}
      />
    </>
  );
}

/** Marks an up-next episode watched, then refreshes the watchlist so the
 *  row advances to the following episode. */
function useMarkWatched() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const mutation = useMutation({
    mutationFn: (item: UpNextItem) =>
      updateWatchedEp({
        data: {
          showId: item.showId,
          seasonNumber: item.next.seasonNumber,
          episodeNumber: item.next.episodeNumber,
        },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: watchlistKeys.all });
      // The library route caches watched episodes too.
      void router.invalidate();
    },
    onError: () => toast.error("Couldn't mark that episode watched"),
  });
  return {
    ...mutation,
    isPendingFor: (showId: number) =>
      mutation.isPending && mutation.variables?.showId === showId,
  };
}

function UpNextRow({
  item,
  pending,
  onOpen,
  onWatched,
}: {
  item: UpNextItem;
  pending: boolean;
  onOpen: () => void;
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
        <button
          type="button"
          onClick={onOpen}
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
        </button>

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
