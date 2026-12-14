import type { BillingPlan, NearbyPlace, Payment, PlaceResult, Stats, User, Visit, WishlistItem } from "./types";

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    credentials: "same-origin",
    headers:
      options.body instanceof FormData
        ? undefined
        : { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let message = "Er ging iets mis.";
    try {
      const data = await res.json();
      message = data.error || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  register: (name: string, email: string, password: string) =>
    request<{ user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ ok: true }>("/api/auth/logout", { method: "POST" }),
  logoutAll: () => request<{ ok: true }>("/api/auth/logout-all", { method: "POST" }),
  me: () => request<{ user: User }>("/api/auth/me"),
  updateProfile: (name: string) =>
    request<{ user: User }>("/api/auth/profile", { method: "PUT", body: JSON.stringify({ name }) }),
  updateEmail: (email: string, password: string) =>
    request<{ user: User }>("/api/auth/email", { method: "PUT", body: JSON.stringify({ email, password }) }),
  updatePassword: (current: string, next: string) =>
    request<{ ok: true }>("/api/auth/password", { method: "PUT", body: JSON.stringify({ current, next }) }),
  deleteAccount: (password: string) =>
    request<{ ok: true }>("/api/auth/account", { method: "DELETE", body: JSON.stringify({ password }) }),

  // Places — mode "food" (standaard) of "address" (elk adres, voor handmatig prikken)
  searchPlaces: (q: string, mode: "food" | "address" = "food") =>
    request<{ results: PlaceResult[] }>(
      `/api/places/search?q=${encodeURIComponent(q)}${mode === "address" ? "&mode=address" : ""}`,
    ),
  // Nabije eetgelegenheden binnen een bbox (zuid,west,noord,oost)
  nearby: (s: number, w: number, n: number, e: number) =>
    request<{ places: NearbyPlace[]; tooWide?: boolean }>(
      `/api/places/nearby?bbox=${s},${w},${n},${e}`,
    ),

  // Visits
  getVisits: () => request<{ visits: Visit[] }>("/api/visits"),
  createVisit: (form: FormData) =>
    request<{ visit: Visit }>("/api/visits", { method: "POST", body: form }),
  updateVisit: (id: number, data: Partial<Visit>) =>
    request<{ visit: Visit }>(`/api/visits/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteVisit: (id: number) =>
    request<{ ok: true }>(`/api/visits/${id}`, { method: "DELETE" }),

  // Wishlist
  getWishlist: () => request<{ wishlist: WishlistItem[] }>("/api/wishlist"),
  addWishlist: (data: Partial<WishlistItem>) =>
    request<{ item: WishlistItem }>("/api/wishlist", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteWishlist: (id: number) =>
    request<{ ok: true }>(`/api/wishlist/${id}`, { method: "DELETE" }),

  // Stats
  getStats: () => request<Stats>("/api/stats"),

  // Billing (gesimuleerd)
  getPlans: () => request<{ plans: BillingPlan[] }>("/api/billing/plans"),
  checkout: (interval: "monthly" | "yearly") =>
    request<{ user: User; payment: { reference: string; amountCents: number; interval: string; simulated: boolean } }>(
      "/api/billing/checkout",
      { method: "POST", body: JSON.stringify({ interval }) },
    ),
  cancelPlus: () => request<{ user: User }>("/api/billing/cancel", { method: "POST" }),
  resumePlus: () => request<{ user: User }>("/api/billing/resume", { method: "POST" }),
  billingHistory: () => request<{ payments: Payment[] }>("/api/billing/history"),
};
