import { Router } from "express";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { db } from "../db.js";
import { requireAuth, type AuthedRequest } from "../auth.js";

// Foto's zijn privé: alleen de eigenaar van het bezoek mag ze zien.
export const uploadsRouter = Router();
uploadsRouter.use(requireAuth);

const __dirname = dirname(fileURLToPath(import.meta.url));
const uploadsDir = join(__dirname, "..", "..", "uploads");

// Alleen de bestandsnamen die multer genereert (uuid + extensie); voorkomt path traversal.
const SAFE_NAME = /^[0-9a-f-]{36}\.[a-z0-9]{1,5}$/i;

uploadsRouter.get("/:file", (req: AuthedRequest, res) => {
  const file = req.params.file;
  if (!SAFE_NAME.test(file)) return res.status(404).end();

  const owned = db
    .prepare("SELECT 1 FROM visits WHERE photo = ? AND user_id = ?")
    .get(`/uploads/${file}`, req.userId);
  const path = join(uploadsDir, file);
  // Zelfde antwoord voor "bestaat niet" en "niet van jou": verraadt niet welke foto's er zijn.
  if (!owned || !existsSync(path)) return res.status(404).end();

  res.setHeader("Cache-Control", "private, max-age=3600");
  res.sendFile(path);
});
