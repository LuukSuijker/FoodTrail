// Eenvoudige in-memory limiter met een glijdend venster.
// Bij meerdere server-instanties zou dit naar een gedeelde opslag (bijv. Redis) moeten.

export class SlidingLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private max: number,
    private windowMs: number,
  ) {
    // Oude sleutels periodiek opruimen zodat het geheugen niet blijft groeien.
    setInterval(() => {
      const now = Date.now();
      for (const [key, times] of this.hits) {
        const fresh = times.filter((t) => now - t < this.windowMs);
        if (fresh.length) this.hits.set(key, fresh);
        else this.hits.delete(key);
      }
    }, this.windowMs).unref();
  }

  private recent(key: string): number[] {
    const now = Date.now();
    const times = (this.hits.get(key) || []).filter((t) => now - t < this.windowMs);
    this.hits.set(key, times);
    return times;
  }

  /** Is de limiet voor deze sleutel bereikt? (registreert niets) */
  isBlocked(key: string): boolean {
    return this.recent(key).length >= this.max;
  }

  /** Registreer een poging; geeft true terug als de limiet daarmee bereikt is. */
  hit(key: string): boolean {
    const times = this.recent(key);
    times.push(Date.now());
    return times.length >= this.max;
  }

  reset(key: string) {
    this.hits.delete(key);
  }

  /** Seconden tot de oudste poging uit het venster valt. */
  retryAfter(key: string): number {
    const times = this.recent(key);
    if (!times.length) return 0;
    return Math.ceil((times[0] + this.windowMs - Date.now()) / 1000);
  }
}
