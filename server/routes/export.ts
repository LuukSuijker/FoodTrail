import { Router } from "express";
import { db } from "../db.js";
import { requireAuth, type AuthedRequest } from "../auth.js";
import { isPlusActive, type UserRow } from "../plan.js";

export const exportRouter = Router();
exportRouter.use(requireAuth);

// Data-export is een Plus-functie.
exportRouter.get("/", (req: AuthedRequest, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.userId) as UserRow | undefined;
  if (!user) return res.status(401).json({ error: "Niet ingelogd" });
  if (!isPlusActive(user)) {
    return res.status(403).json({ error: "Exporteren is een FoodTrail Plus-functie.", upgrade: true });
  }

  const format = req.query.format === "csv" ? "csv" : "json";
  const visits = db
    .prepare("SELECT * FROM visits WHERE user_id = ? ORDER BY visited_on DESC")
    .all(req.userId) as Record<string, unknown>[];

  if (format === "csv") {
    const cols = ["place_name", "address", "lat", "lng", "cuisine", "rating", "price_level", "dish", "notes", "visited_on"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [cols.join(","), ...visits.map((v) => cols.map((c) => esc(v[c])).join(","))];
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="foodtrail-export.csv"');
    return res.send("﻿" + rows.join("\r\n"));
  }

  const wishlist = db
    .prepare("SELECT * FROM wishlist WHERE user_id = ? ORDER BY created_at DESC")
    .all(req.userId);
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Content-Disposition", 'attachment; filename="foodtrail-export.json"');
  res.send(JSON.stringify({ exportedAt: new Date().toISOString(), visits, wishlist }, null, 2));
});
