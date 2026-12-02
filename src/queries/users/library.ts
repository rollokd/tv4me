import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { getLibraryPayload } from "@/lib/actions";

export const showStatusSchema = z.enum(["active", "paused", "abandoned"]);

export const libraryShowSchema = z.object({
  tmdbTvId: z.number(),
  title: z.string(),
  status: showStatusSchema,
  poster_path: z.string().nullable().optional(),
});

export const userLibraryPayloadSchema = z.object({
  libraryShowIds: z.array(z.number()),
  libraryShows: z.array(libraryShowSchema),
});

export type LibraryShow = z.infer<typeof libraryShowSchema>;
export type UserLibraryPayload = z.infer<typeof userLibraryPayloadSchema>;

export const userLibraryKeys = {
  all: ["users"] as const,
  library: () => [...userLibraryKeys.all, "me", "library"] as const,
};

export async function fetchUserLibrary() {
  return userLibraryPayloadSchema.parse(await getLibraryPayload());
}

export function userLibraryQueryOptions(_userId: string, enabled = true) {
  return queryOptions({
    queryKey: userLibraryKeys.library(),
    queryFn: fetchUserLibrary,
    enabled,
  });
}
