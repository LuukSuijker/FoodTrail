import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "../db.js";
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signToken,
  type AuthedRequest,
} from "../auth.js";
import { publicUser } from "../plan.js";
import { deletePhotoFile } from "./visits.js";

export const authRouter = Router();

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
}

authRouter.post("/register", (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!name || !email || !password) {
    return res.status(400).json({ error: "Vul naam, e-mail en wachtwoord in." });
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: "Ongeldig e-mailadres." });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Wachtwoord moet minstens 6 tekens zijn." });
  }

  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) {
    return res.status(409).json({ error: "Er bestaat al een account met dit e-mailadres." });
  }

  const hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)")
    .run(name, email, hash);
  const userId = Number(info.lastInsertRowid);

  const token = signToken(userId);
  setAuthCookie(res, token);
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as UserRow;
  res.json({ user: publicUser(row) });
});

authRouter.post("/login", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  const user = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email) as UserRow | undefined;

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "Onjuiste e-mail of wachtwoord." });
  }

  const token = signToken(user.id);
  setAuthCookie(res, token);
  res.json({ user: publicUser(user) });
});

authRouter.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, (req: AuthedRequest, res) => {
  const user = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(req.userId) as UserRow | undefined;
  if (!user) return res.status(401).json({ error: "Niet ingelogd" });
  res.json({ user: publicUser(user) });
});

function loadFull(id: number | undefined) {
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as
    | (UserRow & { password_hash: string })
    | undefined;
}

// Naam wijzigen.
authRouter.put("/profile", requireAuth, (req: AuthedRequest, res) => {
  const name = String(req.body?.name || "").trim();
  if (!name) return res.status(400).json({ error: "Naam mag niet leeg zijn." });
  db.prepare("UPDATE users SET name = ? WHERE id = ?").run(name, req.userId);
  res.json({ user: publicUser(loadFull(req.userId)!) });
});

// E-mail wijzigen (huidig wachtwoord ter bevestiging).
authRouter.put("/email", requireAuth, (req: AuthedRequest, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: "Ongeldig e-mailadres." });
  }
  const user = loadFull(req.userId);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "Wachtwoord onjuist." });
  }
  const taken = db.prepare("SELECT id FROM users WHERE email = ? AND id != ?").get(email, req.userId);
  if (taken) return res.status(409).json({ error: "Dit e-mailadres is al in gebruik." });

  db.prepare("UPDATE users SET email = ? WHERE id = ?").run(email, req.userId);
  res.json({ user: publicUser(loadFull(req.userId)!) });
});

// Wachtwoord wijzigen.
authRouter.put("/password", requireAuth, (req: AuthedRequest, res) => {
  const current = String(req.body?.current || "");
  const next = String(req.body?.next || "");
  if (next.length < 6) {
    return res.status(400).json({ error: "Nieuw wachtwoord moet minstens 6 tekens zijn." });
  }
  const user = loadFull(req.userId);
  if (!user || !bcrypt.compareSync(current, user.password_hash)) {
    return res.status(401).json({ error: "Huidig wachtwoord onjuist." });
  }
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
    bcrypt.hashSync(next, 10),
    req.userId,
  );
  res.json({ ok: true });
});

// Account verwijderen (wachtwoord ter bevestiging). Cascade wist alle data.
authRouter.delete("/account", requireAuth, (req: AuthedRequest, res) => {
  const password = String(req.body?.password || "");
  const user = loadFull(req.userId);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "Wachtwoord onjuist." });
  }
  // Fotobestanden staan buiten de database; eerst de paden ophalen, want de cascade wist de rijen.
  const photos = db
    .prepare("SELECT photo FROM visits WHERE user_id = ? AND photo IS NOT NULL")
    .all(req.userId) as { photo: string }[];

  db.transaction(() => {
    // Echte betalingen: fiscale bewaarplicht (7 jaar, AVG art. 17 lid 3 sub b). Loskoppelen van
    // het account en alleen de factuurgegevens bewaren tot eind van het 7e jaar na betaling.
    db.prepare(
      `UPDATE payments
          SET customer_name = ?, customer_email = ?, account_deleted_at = datetime('now'),
              retain_until = datetime(created_at, 'start of year', '+8 years')
        WHERE user_id = ? AND simulated = 0`,
    ).run(user.name, user.email, req.userId);
    // Gesimuleerde betalingen hebben geen bewaarplicht.
    db.prepare("DELETE FROM payments WHERE user_id = ? AND simulated = 1").run(req.userId);
    // Cascade wist bezoeken en wishlist; bewaarde betalingen krijgen user_id = NULL.
    db.prepare("DELETE FROM users WHERE id = ?").run(req.userId);
  })();
  photos.forEach((p) => deletePhotoFile(p.photo));
  // Oude pagina-kopieën uit het WAL-bestand verwijderen (secure_delete wist de hoofddatabase).
  db.pragma("wal_checkpoint(TRUNCATE)");

  clearAuthCookie(res);
  res.json({ ok: true });
});
