import { queryOptions } from "@tanstack/react-query";
import { getProfileStats } from "@/lib/actions";

export const profileKeys = {
  stats: ["users", "me", "profile-stats"] as const,
};

export function profileStatsQueryOptions() {
  return queryOptions({
    queryKey: profileKeys.stats,
    queryFn: () => getProfileStats(),
  });
}
