import { Router } from "express";

export const placesRouter = Router();

// Simpele in-memory cache (o.a. voor Overpass en Nominatim).
const cache = new Map<string, { at: number; data: unknown }>();
const TTL = 1000 * 60 * 10; // 10 minuten

// --- Nominatim volgens het gebruiksbeleid: operations.osmfoundation.org/policies/nominatim/ ---
// - Geen auto-complete: de frontend zoekt alleen op Enter/knop.
// - Max. 1 verzoek per seconde voor ALLE gebruikers samen: globale wachtrij hieronder.
// - Resultaten cachen; de dienst moet zonder app-update omgezet kunnen worden (NOMINATIM_URL).
// - User-Agent die de app identificeert, met contactgegevens (FOODTRAIL_CONTACT).
const NOMINATIM_URL = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org";
const CONTACT = process.env.FOODTRAIL_CONTACT;
const USER_AGENT = CONTACT ? `FoodTrail/1.0 (${CONTACT})` : "FoodTrail/1.0";
if (!CONTACT && process.env.NODE_ENV === "production") {
  console.warn("⚠️  Zet FOODTRAIL_CONTACT (e-mail of URL) — vereist door het Nominatim-gebruiksbeleid.");
}

const SEARCH_TTL = 1000 * 60 * 60 * 24; // 24 uur
const SEARCH_CACHE_MAX = 2000;
const searchCache = new Map<string, { at: number; data: unknown }>();

const MIN_GAP_MS = 1100; // iets ruimer dan 1 per seconde
const MAX_QUEUE = 5; // langere wachtrij = "het is druk"
let nextSlot = 0;
let queued = 0;

class BusyError extends Error {}

// Voert verzoeken één voor één uit met minstens MIN_GAP_MS ertussen, over alle gebruikers heen.
async function throttled<T>(fn: () => Promise<T>): Promise<T> {
  if (queued >= MAX_QUEUE) throw new BusyError();
  queued++;
  try {
    const now = Date.now();
    const wait = Math.max(0, nextSlot - now);
    nextSlot = Math.max(nextSlot, now) + MIN_GAP_MS;
    if (wait) await new Promise((r) => setTimeout(r, wait));
    return await fn();
  } finally {
    queued--;
  }
}

// Per gebruiker (IP) max. 10 zoekopdrachten per minuut, zodat één persoon de wachtrij niet vult.
const PER_CLIENT_LIMIT = 10;
const clientHits = new Map<string, number[]>();
function overClientLimit(ip: string): boolean {
  const now = Date.now();
  const hits = (clientHits.get(ip) || []).filter((t) => now - t < 60_000);
  if (hits.length >= PER_CLIENT_LIMIT) {
    clientHits.set(ip, hits);
    return true;
  }
  hits.push(now);
  clientHits.set(ip, hits);
  return false;
}

interface NominatimResult {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  type?: string;
  category?: string; // jsonv2 gebruikt "category" (= class in oudere API)
  class?: string;
  address?: Record<string, string>;
}

// Alleen plekken die met eten/drinken te maken hebben.
const FOOD_AMENITY = new Set([
  "restaurant", "cafe", "bar", "pub", "fast_food", "food_court",
  "ice_cream", "biergarten", "canteen",
]);
const FOOD_SHOP = new Set([
  "bakery", "pastry", "confectionery", "chocolate", "deli",
  "coffee", "tea", "ice_cream", "cheese",
]);

function isFoodPlace(category: string | undefined, type: string | undefined): boolean {
  if (!category || !type) return false;
  if (category === "amenity") return FOOD_AMENITY.has(type);
  if (category === "shop") return FOOD_SHOP.has(type);
  return false;
}

function label(r: NominatimResult): { name: string; address: string } {
  const a = r.address || {};
  const name =
    r.name ||
    a.amenity ||
    a.shop ||
    a.restaurant ||
    a.cafe ||
    r.display_name.split(",")[0];
  const parts = [
    [a.road, a.house_number].filter(Boolean).join(" "),
    a.postcode,
    a.city || a.town || a.village || a.municipality,
    a.country,
  ].filter(Boolean);
  return { name, address: parts.join(", ") || r.display_name };
}

// Zoek plekken.
//   mode=food (standaard): alleen restaurants/cafés/eetgelegenheden.
//   mode=address: elk adres/plaats (voor handmatig een locatie prikken).
placesRouter.get("/search", async (req, res) => {
  // Normaliseren zodat "Pizza  Napoli" en "pizza napoli" dezelfde cache-hit geven.
  const q = String(req.query.q || "").trim().replace(/\s+/g, " ").slice(0, 200);
  const mode = req.query.mode === "address" ? "address" : "food";
  if (q.length < 3) return res.json({ results: [] });

  const key = `${mode}:${q.toLowerCase()}`;
  const cached = searchCache.get(key);
  if (cached && Date.now() - cached.at < SEARCH_TTL) {
    return res.json({ results: cached.data });
  }

  if (overClientLimit(req.ip || "?")) {
    return res.status(429).json({ error: "Je zoekt erg snel achter elkaar. Wacht even en probeer het opnieuw." });
  }

  const url = new URL(`${NOMINATIM_URL.replace(/\/+$/, "")}/search`);
  url.searchParams.set("q", q);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  // Bij eten-modus halen we meer op en filteren we daarna.
  url.searchParams.set("limit", mode === "food" ? "30" : "8");
  url.searchParams.set("accept-language", "nl");

  try {
    const raw = await throttled(async () => {
      const r = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (!r.ok) throw new Error(`Nominatim ${r.status}`);
      return (await r.json()) as NominatimResult[];
    });

    let results = raw
      .filter((item) =>
        mode === "address"
          ? true
          : isFoodPlace(item.category ?? item.class, item.type),
      )
      .map((item) => {
        const { name, address } = label(item);
        return {
          id: item.place_id,
          name,
          address,
          lat: Number(item.lat),
          lng: Number(item.lon),
          category: item.type,
        };
      });

    if (mode === "food") results = results.slice(0, 10);

    if (searchCache.size >= SEARCH_CACHE_MAX) {
      // Oudste entry eruit (Map behoudt invoegvolgorde).
      searchCache.delete(searchCache.keys().next().value!);
    }
    searchCache.set(key, { at: Date.now(), data: results });
    res.json({ results });
  } catch (err) {
    if (err instanceof BusyError) {
      return res.status(503).json({ error: "Het is even druk met zoeken. Probeer het over een paar seconden opnieuw." });
    }
    console.error("Geocode error:", err);
    res.status(502).json({ error: "Zoeken lukte niet, probeer het later opnieuw." });
  }
});

// --- Nabije eetgelegenheden binnen een kaart-viewport (Overpass API) ---
interface OverpassNode {
  id: number;
  lat: number;
  lon: number;
  tags?: Record<string, string>;
}

function overpassAddress(tags: Record<string, string>): string {
  const parts = [
    [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" "),
    tags["addr:postcode"],
    tags["addr:city"],
  ].filter(Boolean);
  return parts.join(", ");
}

placesRouter.get("/nearby", async (req, res) => {
  // bbox = zuid,west,noord,oost
  const bbox = String(req.query.bbox || "").split(",").map(Number);
  if (bbox.length !== 4 || bbox.some((n) => !Number.isFinite(n))) {
    return res.status(400).json({ error: "Ongeldige bbox." });
  }
  const [s, w, n, e] = bbox;
  // Weiger te grote gebieden (voorkomt zware queries).
  if (Math.abs(n - s) > 0.08 || Math.abs(e - w) > 0.08) {
    return res.json({ places: [], tooWide: true });
  }

  // Cache op afgerond bbox.
  const key = `nearby:${bbox.map((x) => x.toFixed(3)).join(",")}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < TTL) {
    return res.json({ places: cached.data });
  }

  const filter = "restaurant|cafe|bar|pub|fast_food|ice_cream|food_court|biergarten";
  const query = `[out:json][timeout:15];
    ( node["amenity"~"^(${filter})$"](${s},${w},${n},${e}); );
    out body 80;`;

  // De hoofd-Overpass-server is vaak traag/overbelast; probeer mirrors op volgorde.
  const MIRRORS = [
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.openstreetmap.fr/api/interpreter",
  ];

  async function fetchOverpass(): Promise<OverpassNode[]> {
    let lastErr: unknown;
    for (const url of MIRRORS) {
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "FoodTrail/1.0 (local app)",
          },
          body: "data=" + encodeURIComponent(query),
          signal: AbortSignal.timeout(18000),
        });
        if (!r.ok) throw new Error(`Overpass ${r.status}`);
        const data = (await r.json()) as { elements: OverpassNode[] };
        return data.elements;
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr;
  }

  try {
    const elements = await fetchOverpass();

    const places = elements
      .filter((el) => el.tags?.name)
      .map((el) => ({
        id: el.id,
        name: el.tags!.name,
        address: overpassAddress(el.tags!),
        lat: el.lat,
        lng: el.lon,
        cuisine: el.tags!.cuisine || null,
        amenity: el.tags!.amenity || null,
      }));

    cache.set(key, { at: Date.now(), data: places });
    res.json({ places });
  } catch (err) {
    console.error("Overpass error:", err);
    res.status(502).json({ error: "Kon nabije plekken niet laden." });
  }
});
