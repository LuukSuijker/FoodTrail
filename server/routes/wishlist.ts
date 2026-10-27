import { Router } from "express";
import { db } from "../db.js";
import { requireAuth, type AuthedRequest } from "../auth.js";

export const wishlistRouter = Router();
wishlistRouter.use(requireAuth);

function str(v: unknown): string | null {
  const s = String(v ?? "").trim();
  return s === "" ? null : s;
}

wishlistRouter.get("/", (req: AuthedRequest, res) => {
  const rows = db
    .prepare("SELECT * FROM wishlist WHERE user_id = ? ORDER BY created_at DESC")
    .all(req.userId);
  res.json({ wishlist: rows });
});

wishlistRouter.post("/", (req: AuthedRequest, res) => {
  const b = req.body;
  const placeName = str(b.place_name);
  const lat = Number(b.lat);
  const lng = Number(b.lng);
  if (!placeName || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: "Plek en locatie zijn verplicht." });
  }
  const info = db
    .prepare(
      `INSERT INTO wishlist (user_id, place_name, address, lat, lng, cuisine, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(req.userId, placeName, str(b.address), lat, lng, str(b.cuisine), str(b.notes));
  const row = db.prepare("SELECT * FROM wishlist WHERE id = ?").get(info.lastInsertRowid);
  res.status(201).json({ item: row });
});

wishlistRouter.delete("/:id", (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare("DELETE FROM wishlist WHERE id = ? AND user_id = ?").run(id, req.userId);
  res.json({ ok: true });
});
