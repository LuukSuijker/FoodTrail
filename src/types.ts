export interface User {
  id: number;
  name: string;
  email: string;
  plan: "free" | "plus";
  isPlus: boolean;
  plusUntil: string | null;
  autoRenew: boolean;
  billingInterval: string | null;
  createdAt: string | null;
}

export interface BillingPlan {
  interval: "monthly" | "yearly";
  amountCents: number;
  label: string;
  per: string;
  note?: string;
  perMonthCents?: number;
}

export interface Payment {
  reference: string;
  amount_cents: number;
  interval: string;
  created_at: string;
}

export interface PlaceResult {
  id: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  category?: string;
}

// Een gekozen plek (via zoeken óf handmatig geprikt).
export interface SelectedPlace {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

// Een eetgelegenheid uit OpenStreetMap binnen de kaart-viewport.
export interface NearbyPlace {
  id: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  cuisine: string | null;
  amenity: string | null;
}

export interface Visit {
  id: number;
  user_id: number;
  place_name: string;
  address: string | null;
  lat: number;
  lng: number;
  cuisine: string | null;
  rating: number | null;
  price_level: number | null;
  notes: string | null;
  dish: string | null;
  photo: string | null;
  visited_on: string;
  created_at: string;
}

export interface WishlistItem {
  id: number;
  user_id: number;
  place_name: string;
  address: string | null;
  lat: number;
  lng: number;
  cuisine: string | null;
  notes: string | null;
  created_at: string;
}

export interface Stats {
  plus: boolean;
  totals: {
    totalVisits: number;
    uniquePlaces: number;
    avgRating: number | null;
    favoriteCuisine: string | null;
  };
  byCuisine: { cuisine: string; count: number }[];
  byMonth: { month: string; count: number }[];
  topRated: {
    id: number;
    place_name: string;
    cuisine: string | null;
    rating: number;
    visited_on: string;
    address: string | null;
  }[];
}
