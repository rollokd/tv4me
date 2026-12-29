import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

/** Every query that holds the signed-in user's own data starts with this. */
export const userDataKey = ["users", "me"] as const;

/**
 * Call after anything that changes the user's library or watch history.
 *
 * Inactive queries (other pages' data) are dropped rather than marked stale:
 * route loaders use ensureQueryData, which would hand back the old copy.
 * Queries on screen are refetched, and route loaders run again.
 */
export function useRefreshUserData() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useCallback(async () => {
    queryClient.removeQueries({ queryKey: userDataKey, type: "inactive" });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: userDataKey }),
      router.invalidate(),
    ]);
  }, [queryClient, router]);
}
