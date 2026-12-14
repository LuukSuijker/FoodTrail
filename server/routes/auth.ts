import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "../db.js";
import type { Response } from "express";
import {
  clearAuthCookie,
  requireAuth,
  revokeSessions,
  setAuthCookie,
  signToken,
  type AuthedRequest,
} from "../auth.js";
import { publicUser } from "../plan.js";
import { deletePhotoFile } from "./visits.js";
import { SlidingLimiter } from "../rateLimit.js";

export const authRouter = Router();

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
}

const MIN_PASSWORD = 8;
const QUARTER = 15 * 60 * 1000;

// Brute-force-bescherming: mislukte pogingen per account én per IP-adres.
const loginFailsByEmail = new SlidingLimiter(5, QUARTER);
const loginFailsByIp = new SlidingLimiter(20, QUARTER);
const registrationsByIp = new SlidingLimiter(10, 60 * 60 * 1000);
// Wachtwoordcontroles binnen een sessie (e-mail/wachtwoord wijzigen, account verwijderen).
const passwordChecksByUser = new SlidingLimiter(5, QUARTER);

// Vergelijken met een nep-hash als het account niet bestaat, zodat de reactietijd
// niet verraadt of een e-mailadres geregistreerd is.
const DUMMY_HASH = bcrypt.hashSync("geen-echt-wachtwoord", 10);

function tooMany(res: Response, seconds: number) {
  res.setHeader("Retry-After", String(Math.max(1, seconds)));
  return res.status(429).json({
    error: `Te veel pogingen. Probeer het over ${Math.max(1, Math.ceil(seconds / 60))} minuten opnieuw.`,
  });
}

// Controleert het wachtwoord van een ingelogde gebruiker, met pogingenlimiet.
function checkOwnPassword(req: AuthedRequest, res: Response, password: string, user: { password_hash: string } | undefined) {
  const key = String(req.userId);
  if (passwordChecksByUser.isBlocked(key)) {
    tooMany(res, passwordChecksByUser.retryAfter(key));
    return false;
  }
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    passwordChecksByUser.hit(key);
    res.status(401).json({ error: "Wachtwoord onjuist." });
    return false;
  }
  passwordChecksByUser.reset(key);
  return true;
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
  if (password.length < MIN_PASSWORD) {
    return res.status(400).json({ error: `Wachtwoord moet minstens ${MIN_PASSWORD} tekens zijn.` });
  }
  const ip = req.ip || "?";
  if (registrationsByIp.isBlocked(ip)) return tooMany(res, registrationsByIp.retryAfter(ip));
  registrationsByIp.hit(ip);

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
  const ip = req.ip || "?";

  if (loginFailsByEmail.isBlocked(email)) return tooMany(res, loginFailsByEmail.retryAfter(email));
  if (loginFailsByIp.isBlocked(ip)) return tooMany(res, loginFailsByIp.retryAfter(ip));

  const user = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email) as UserRow | undefined;

  const valid = bcrypt.compareSync(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !valid) {
    loginFailsByEmail.hit(email);
    loginFailsByIp.hit(ip);
    return res.status(401).json({ error: "Onjuiste e-mail of wachtwoord." });
  }
  loginFailsByEmail.reset(email);

  const token = signToken(user.id);
  setAuthCookie(res, token);
  res.json({ user: publicUser(user) });
});

authRouter.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

// Uitloggen op alle apparaten: maakt alle uitgegeven sessies ongeldig.
authRouter.post("/logout-all", requireAuth, (req: AuthedRequest, res) => {
  revokeSessions(req.userId!);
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
  if (!checkOwnPassword(req, res, password, loadFull(req.userId))) return;
  const taken = db.prepare("SELECT id FROM users WHERE email = ? AND id != ?").get(email, req.userId);
  if (taken) return res.status(409).json({ error: "Dit e-mailadres is al in gebruik." });

  db.prepare("UPDATE users SET email = ? WHERE id = ?").run(email, req.userId);
  res.json({ user: publicUser(loadFull(req.userId)!) });
});

// Wachtwoord wijzigen.
authRouter.put("/password", requireAuth, (req: AuthedRequest, res) => {
  const current = String(req.body?.current || "");
  const next = String(req.body?.next || "");
  if (next.length < MIN_PASSWORD) {
    return res.status(400).json({ error: `Nieuw wachtwoord moet minstens ${MIN_PASSWORD} tekens zijn.` });
  }
  if (!checkOwnPassword(req, res, current, loadFull(req.userId))) return;
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
    bcrypt.hashSync(next, 10),
    req.userId,
  );
  // Alle andere sessies (bijv. van iemand die het oude wachtwoord kende) ongeldig maken;
  // de huidige sessie krijgt een nieuw token zodat je zelf ingelogd blijft.
  revokeSessions(req.userId!);
  setAuthCookie(res, signToken(req.userId!));
  res.json({ ok: true });
});

// Account verwijderen (wachtwoord ter bevestiging). Cascade wist alle data.
authRouter.delete("/account", requireAuth, (req: AuthedRequest, res) => {
  const password = String(req.body?.password || "");
  const user = loadFull(req.userId);
  if (!checkOwnPassword(req, res, password, user) || !user) return;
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
