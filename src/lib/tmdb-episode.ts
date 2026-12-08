import { z } from "zod";

const guestStarSchema = z.object({
  name: z.string().optional(),
  character: z.string().nullable().optional(),
  profile_path: z.string().nullable().optional(),
});

const crewMemberSchema = z.object({
  name: z.string().optional(),
  job: z.string().optional(),
  department: z.string().optional(),
  profile_path: z.string().nullable().optional(),
});

export const tmdbEpisodeDetailSchema = z.object({
  air_date: z.string().nullable().optional(),
  crew: z.array(crewMemberSchema).optional(),
  episode_number: z.number(),
  episode_type: z.string().optional(),
  guest_stars: z.array(guestStarSchema).optional(),
  id: z.number(),
  name: z.string(),
  overview: z.string().nullable().optional(),
  runtime: z.number().nullable().optional(),
  season_number: z.number(),
  still_path: z.string().nullable().optional(),
  vote_average: z.number().optional(),
  vote_count: z.number().optional(),
});

export type TmdbEpisodeDetail = z.infer<typeof tmdbEpisodeDetailSchema>;
