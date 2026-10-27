import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync, existsSync, unlinkSync } from "node:fs";
import { db } from "../db.js";
import { requireAuth, type AuthedRequest } from "../auth.js";

export const visitsRouter = Router();
visitsRouter.use(requireAuth);

const __dirname = dirname(fileURLToPath(import.meta.url));
const uploadsDir = join(__dirname, "..", "..", "uploads");
mkdirSync(uploadsDir, { recursive: true });

// Wist het fotobestand achter een opgeslagen pad (bijv. "/uploads/abc.jpg").
export function deletePhotoFile(photo: string | null) {
  if (!photo) return;
  const file = join(uploadsDir, photo.replace("/uploads/", ""));
  if (existsSync(file)) {
    try {
      unlinkSync(file);
    } catch {
      /* ignore */
    }
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname)}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype.startsWith("image/")),
});

interface VisitRow {
  id: number;
  photo: string | null;
}

function num(v: unknown): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function str(v: unknown): string | null {
  const s = String(v ?? "").trim();
  return s === "" ? null : s;
}

// Alle bezoeken van de ingelogde gebruiker.
visitsRouter.get("/", (req: AuthedRequest, res) => {
  const rows = db
    .prepare("SELECT * FROM visits WHERE user_id = ? ORDER BY visited_on DESC, id DESC")
    .all(req.userId);
  res.json({ visits: rows });
});

// Nieuw bezoek aanmaken (met optionele foto).
visitsRouter.post("/", upload.single("photo"), (req: AuthedRequest, res) => {
  const b = req.body;
  const placeName = str(b.place_name);
  const lat = num(b.lat);
  const lng = num(b.lng);
  const visitedOn = str(b.visited_on) || new Date().toISOString().slice(0, 10);

  if (!placeName || lat === null || lng === null) {
    return res.status(400).json({ error: "Plek en locatie zijn verplicht." });
  }

  const photo = req.file ? `/uploads/${req.file.filename}` : null;
  const rating = num(b.rating);
  const priceLevel = num(b.price_level);

  const info = db
    .prepare(
      `INSERT INTO visits
        (user_id, place_name, address, lat, lng, cuisine, rating, price_level, notes, dish, photo, visited_on)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      req.userId,
      placeName,
      str(b.address),
      lat,
      lng,
      str(b.cuisine),
      rating,
      priceLevel,
      str(b.notes),
      str(b.dish),
      photo,
      visitedOn,
    );

  const row = db.prepare("SELECT * FROM visits WHERE id = ?").get(info.lastInsertRowid);
  res.status(201).json({ visit: row });
});

// Bezoek bijwerken (zonder foto-wijziging voor de eenvoud).
visitsRouter.put("/:id", (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db
    .prepare("SELECT * FROM visits WHERE id = ? AND user_id = ?")
    .get(id, req.userId) as VisitRow | undefined;
  if (!existing) return res.status(404).json({ error: "Bezoek niet gevonden." });

  const b = req.body;
  db.prepare(
    `UPDATE visits SET
      place_name = COALESCE(?, place_name),
      address = ?, cuisine = ?, rating = ?, price_level = ?,
      notes = ?, dish = ?, visited_on = COALESCE(?, visited_on)
     WHERE id = ? AND user_id = ?`,
  ).run(
    str(b.place_name),
    str(b.address),
    str(b.cuisine),
    num(b.rating),
    num(b.price_level),
    str(b.notes),
    str(b.dish),
    str(b.visited_on),
    id,
    req.userId,
  );

  const row = db.prepare("SELECT * FROM visits WHERE id = ?").get(id);
  res.json({ visit: row });
});

// Bezoek verwijderen (incl. bijbehorende foto).
visitsRouter.delete("/:id", (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const row = db
    .prepare("SELECT * FROM visits WHERE id = ? AND user_id = ?")
    .get(id, req.userId) as VisitRow | undefined;
  if (!row) return res.status(404).json({ error: "Bezoek niet gevonden." });

  deletePhotoFile(row.photo);
  db.prepare("DELETE FROM visits WHERE id = ? AND user_id = ?").run(id, req.userId);
  res.json({ ok: true });
});
