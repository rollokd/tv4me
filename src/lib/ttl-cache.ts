/**
 * Small in-memory cache for server-side TMDB responses.
 *
 * - Each entry expires after its own TTL, which the caller picks from the
 *   value (a finished show can be cached longer than one still airing).
 * - Concurrent requests for the same key share one in-flight fetch, so ten
 *   users opening the same show at once cost one TMDB call.
 * - Failed fetches are never cached; the next request tries again.
 * - Bounded size: when full, the least recently used entry is evicted.
 *
 * It lives in the server instance's memory, so it is per instance and is
 * emptied on a cold start. That is fine as an upstream-call reducer; it is
 * never the source of truth.
 */

type Entry<V> = { value: V; expiresAt: number };

export class TtlCache<V> {
  private entries = new Map<string, Entry<V>>();
  private inFlight = new Map<string, Promise<V>>();

  constructor(private readonly maxEntries: number) {}

  async getOrFetch(
    key: string,
    fetcher: () => Promise<V>,
    ttlMs: (value: V) => number,
  ): Promise<V> {
    const hit = this.entries.get(key);
    if (hit && hit.expiresAt > Date.now()) {
      // Re-insert so Map order tracks recency (oldest first).
      this.entries.delete(key);
      this.entries.set(key, hit);
      return hit.value;
    }
    if (hit) this.entries.delete(key);

    const pending = this.inFlight.get(key);
    if (pending) return pending;

    const request = fetcher()
      .then((value) => {
        this.set(key, value, ttlMs(value));
        return value;
      })
      .finally(() => this.inFlight.delete(key));
    this.inFlight.set(key, request);
    return request;
  }

  private set(key: string, value: V, ttl: number) {
    if (ttl <= 0) return;
    this.entries.set(key, { value, expiresAt: Date.now() + ttl });
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }
}
