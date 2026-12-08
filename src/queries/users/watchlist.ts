import { queryOptions } from "@tanstack/react-query";
import { getWatchlist } from "@/lib/actions";

export const watchlistKeys = {
  all: ["users", "me", "watchlist"] as const,
};

export function watchlistQueryOptions() {
  return queryOptions({
    queryKey: watchlistKeys.all,
    queryFn: () => getWatchlist(),
  });
}
