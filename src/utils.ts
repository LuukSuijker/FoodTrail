export function euro(cents: number): string {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function priceLabel(level: number | null): string {
  if (!level) return "";
  return "€".repeat(level);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString("nl-NL", { month: "short", year: "2-digit" });
}

const CUISINE_EMOJI: Record<string, string> = {
  Italiaans: "🍝", Frans: "🥐", Aziatisch: "🥢", Japans: "🍣", Chinees: "🥡",
  Thais: "🌶️", Indiaas: "🍛", Mexicaans: "🌮", Grieks: "🥙", Turks: "🥙",
  Marokkaans: "🍲", Amerikaans: "🍔", Spaans: "🥘", Nederlands: "🧀",
  Vegetarisch: "🥗", "Vis & zeevruchten": "🦐", Fastfood: "🍟", Café: "☕",
};

export function cuisineEmoji(cuisine: string | null): string {
  if (!cuisine) return "🍽️";
  return CUISINE_EMOJI[cuisine] || "🍽️";
}
