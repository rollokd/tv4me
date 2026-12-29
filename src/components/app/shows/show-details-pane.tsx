import { useMemo } from "react";
import EpisodeList from "./episode-list";
import { useShowsShell } from "./shows-shell";
import { Link } from "@tanstack/react-router";

export default function ShowDetailsPane({ showId }: { showId: number }) {
  const { series } = useShowsShell();
  const selectedSeries = useMemo(
    () => series.find((show) => show.id === showId),
    [series, showId],
  );

  if (!selectedSeries) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="text-xl font-semibold tracking-tight">Show not found</p>
        <p className="mt-2 text-sm text-muted-foreground">
          This show isn&apos;t in your library.
        </p>
        <Link
          to="/shows"
          className="mt-4 inline-block text-sm font-medium text-accent hover:underline"
        >
          Back to Library
        </Link>
      </div>
    );
  }

  return (
    <EpisodeList
      currShow={showId}
      selectedSeries={selectedSeries}
      showMobileBackButton
    />
  );
}
