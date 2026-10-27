// Gedeelde logica rond het Plus-abonnement.

export interface UserRow {
  id: number;
  name: string;
  email: string;
  plan?: string | null;
  plus_until?: string | null;
  plus_auto_renew?: number | null;
  billing_interval?: string | null;
  created_at?: string | null;
}

export interface PublicUser {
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

// Actief Plus = er is een verloopdatum die nog in de toekomst ligt.
export function isPlusActive(row: UserRow): boolean {
  if (!row.plus_until) return false;
  return new Date(row.plus_until).getTime() > Date.now();
}

export function publicUser(row: UserRow): PublicUser {
  const active = isPlusActive(row);
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    plan: active ? "plus" : "free",
    isPlus: active,
    plusUntil: row.plus_until ?? null,
    autoRenew: Boolean(row.plus_auto_renew),
    billingInterval: row.billing_interval ?? null,
    createdAt: row.created_at ?? null,
  };
}
