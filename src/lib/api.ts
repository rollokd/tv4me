import {
  SeriesExtended,
  SearchResponse,
  ConfigurationResponse,
} from "./definitions";
import { mapWithConcurrency } from "./concurrency";
import { TtlCache } from "./ttl-cache";

const BASE_URL = "https://api.themoviedb.org/3/";
const TMDB_MAX_RETRIES = 2;
const SEASON_CONCURRENCY = 4;

// --- Cache policy -----------------------------------------------------------
// Data that can still change (airing shows, upcoming episodes) is cached for
// an hour, so new episodes and date changes show up quickly. Data that has
// settled (ended shows, seasons that finished airing) is cached much longer.
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const TTL = {
  search: 15 * MINUTE,
  live: 1 * HOUR,
  endedShow: 1 * DAY,
  settled: 7 * DAY,
};

// A season/episode counts as settled two weeks after its last air date;
// TMDB edits (runtime, stills, guest cast) mostly land in the days after.
const SETTLE_AFTER = 14 * DAY;

function isSettled(airDate: string | null | undefined) {
  if (!airDate) return false; // unannounced dates can change any time
  const aired = Date.parse(airDate);
  return Number.isFinite(aired) && Date.now() - aired > SETTLE_AFTER;
}

type Season = SeriesExtended["seasons"][number];

const showCache = new TtlCache<SeriesExtended>(500);
const seasonCache = new TtlCache<Season>(1000);
const episodeCache = new TtlCache<unknown>(300);
const searchCache = new TtlCache<SearchResponse[]>(200);

const showTtl = (show: SeriesExtended) =>
  show.status === "Ended" || show.status === "Canceled"
    ? TTL.endedShow
    : TTL.live;

const seasonTtl = (season: Season) => {
  const episodes = season.episodes ?? [];
  const settled =
    episodes.length > 0 && episodes.every((ep) => isSettled(ep.air_date));
  return settled ? TTL.settled : TTL.live;
};

function authHeader() {
  const token = process.env.TMDB_READ_TOKEN;
  if (!token) {
    throw new Error("TMDB_READ_TOKEN is not set");
  }
  return { Authorization: `Bearer ${token}` };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function tmdbJson<T>(url: string, attempt = 0): Promise<T> {
  const response = await fetch(url, {
    headers: authHeader(),
  });

  if (response.status === 429 && attempt < TMDB_MAX_RETRIES) {
    const retryAfterSeconds = Number(
      response.headers.get("retry-after") ?? "1",
    );
    const waitMs =
      Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
        ? retryAfterSeconds * 1000
        : 1000 * (attempt + 1);
    await sleep(waitMs);
    return tmdbJson<T>(url, attempt + 1);
  }

  if (!response.ok) {
    // Log upstream details server-side only; server-function errors are
    // serialized to the client, so never include the TMDB response body.
    const text = await response.text().catch(() => "");
    console.error(
      `TMDB ${response.status} for ${new URL(url).pathname}`,
      text.slice(0, 200),
    );
    throw new Error(
      response.status === 404
        ? "Show not found"
        : "TV data is temporarily unavailable",
    );
  }
  return response.json() as Promise<T>;
}

export async function getShows() {
  return tmdbJson<unknown>(BASE_URL + "trending/tv/day?page=1");
}

export function getShow(id: number): Promise<SeriesExtended> {
  return showCache.getOrFetch(
    `tv/${id}`,
    () => tmdbJson<SeriesExtended>(`${BASE_URL}tv/${id}`),
    showTtl,
  );
}

export function getSeason(id: number, seasonNumber: number): Promise<Season> {
  return seasonCache.getOrFetch(
    `tv/${id}/season/${seasonNumber}`,
    () => tmdbJson<Season>(`${BASE_URL}tv/${id}/season/${seasonNumber}`),
    seasonTtl,
  );
}

/** Show details plus every regular season (with episodes). */
export async function getSeriesInfo(id: number): Promise<SeriesExtended> {
  const show = await getShow(id);
  const seasonNumbers = (show.seasons ?? [])
    .map((s) => s.season_number)
    .filter((n) => n > 0);
  const seasons = await mapWithConcurrency(
    seasonNumbers,
    SEASON_CONCURRENCY,
    (n) => getSeason(id, n),
  );
  // Copy: the cached show object is shared and must not be mutated.
  return { ...show, seasons };
}

export async function getEpisodes(id: number): Promise<number> {
  const data = await tmdbJson<SeriesExtended>(`${BASE_URL}tv/${id}`);
  return data.number_of_episodes;
}

export async function getSearchResults(
  query: string,
): Promise<SearchResponse[]> {
  const params = new URLSearchParams({
    query,
    include_adult: "false",
    language: "en-US",
    page: "1",
  });
  return searchCache.getOrFetch(
    `search/${query.toLowerCase()}`,
    async () => {
      const data = await tmdbJson<{ results?: SearchResponse[] }>(
        `${BASE_URL}search/tv?${params.toString()}`,
      );
      return data.results ?? [];
    },
    () => TTL.search,
  );
}

export async function getConfiguration(): Promise<ConfigurationResponse> {
  return tmdbJson<ConfigurationResponse>(`${BASE_URL}configuration`);
}

export async function getTvEpisode(
  tvId: number,
  seasonNumber: number,
  episodeNumber: number,
): Promise<unknown> {
  const path = `tv/${tvId}/season/${seasonNumber}/episode/${episodeNumber}`;
  return episodeCache.getOrFetch(
    path,
    () => tmdbJson<unknown>(BASE_URL + path),
    (episode) =>
      isSettled((episode as { air_date?: string | null }).air_date)
        ? TTL.settled
        : TTL.live,
  );
}
