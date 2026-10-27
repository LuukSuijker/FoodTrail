import { Router } from "express";
import { randomUUID } from "node:crypto";
import { db } from "../db.js";
import { requireAuth, type AuthedRequest } from "../auth.js";
import { publicUser, type UserRow } from "../plan.js";

export const billingRouter = Router();

// Prijzen (in centen). Jaar is voordeliger — bewust "annual-first".
export const PLANS = {
  monthly: { interval: "monthly", amountCents: 299, label: "Maandelijks" },
  yearly: { interval: "yearly", amountCents: 2400, label: "Jaarlijks" },
} as const;

type Interval = keyof typeof PLANS;

billingRouter.get("/plans", (_req, res) => {
  res.json({
    plans: [
      { ...PLANS.monthly, per: "maand" },
      { ...PLANS.yearly, per: "jaar", note: "Bespaar 33%", perMonthCents: 200 },
    ],
  });
});

billingRouter.use(requireAuth);

function loadUser(id: number): UserRow | undefined {
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
}

function addInterval(from: Date, interval: Interval): Date {
  const d = new Date(from);
  if (interval === "monthly") d.setMonth(d.getMonth() + 1);
  else d.setFullYear(d.getFullYear() + 1);
  return d;
}

// Gesimuleerde afrekening: geen echte betaalprovider — schrijft niets af.
// Later te vervangen door een Stripe Checkout-sessie + webhook.
billingRouter.post("/checkout", (req: AuthedRequest, res) => {
  const interval = String(req.body?.interval || "") as Interval;
  const plan = PLANS[interval];
  if (!plan) return res.status(400).json({ error: "Ongeldig abonnement." });

  const user = loadUser(req.userId!);
  if (!user) return res.status(401).json({ error: "Niet ingelogd" });

  // Bij een lopend abonnement verlengen we vanaf de huidige einddatum.
  const base =
    user.plus_until && new Date(user.plus_until).getTime() > Date.now()
      ? new Date(user.plus_until)
      : new Date();
  const until = addInterval(base, interval);
  const reference = `FT-${randomUUID().slice(0, 8).toUpperCase()}`;

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE users
         SET plan = 'plus', plus_until = ?, plus_auto_renew = 1, billing_interval = ?
       WHERE id = ?`,
    ).run(until.toISOString(), interval, user.id);

    db.prepare(
      `INSERT INTO payments (user_id, reference, amount_cents, interval, simulated)
       VALUES (?, ?, ?, ?, 1)`,
    ).run(user.id, reference, plan.amountCents, interval);
    // NB: een echte Stripe-webhook moet hier simulated = 0 opslaan, zodat de bewaarplicht geldt.
  });
  tx();

  const updated = loadUser(user.id)!;
  res.json({
    user: publicUser(updated),
    payment: {
      reference,
      amountCents: plan.amountCents,
      interval,
      simulated: true,
    },
  });
});

// Opzeggen: auto-verlengen uit. Toegang blijft tot de einddatum.
billingRouter.post("/cancel", (req: AuthedRequest, res) => {
  db.prepare("UPDATE users SET plus_auto_renew = 0 WHERE id = ?").run(req.userId);
  const updated = loadUser(req.userId!)!;
  res.json({ user: publicUser(updated) });
});

// Heractiveren van auto-verlengen (zolang het abonnement nog loopt).
billingRouter.post("/resume", (req: AuthedRequest, res) => {
  db.prepare(
    "UPDATE users SET plus_auto_renew = 1 WHERE id = ? AND plus_until > datetime('now')",
  ).run(req.userId);
  const updated = loadUser(req.userId!)!;
  res.json({ user: publicUser(updated) });
});

billingRouter.get("/history", (req: AuthedRequest, res) => {
  const payments = db
    .prepare("SELECT reference, amount_cents, interval, created_at FROM payments WHERE user_id = ? ORDER BY id DESC")
    .all(req.userId);
  res.json({ payments });
});
