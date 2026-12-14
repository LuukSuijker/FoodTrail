import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { db } from "./db.js";

const IS_PROD = process.env.NODE_ENV === "production";
const DEV_SECRET = "foodtrail-dev-secret-change-me";

// In productie weigeren we te starten zonder een echte, lange sleutel: met de bekende
// dev-sleutel kan iedereen geldige login-tokens maken.
if (IS_PROD && (!process.env.FOODTRAIL_SECRET || process.env.FOODTRAIL_SECRET.length < 32)) {
  console.error("❌ FOODTRAIL_SECRET ontbreekt of is korter dan 32 tekens. Server start niet.");
  process.exit(1);
}
const SECRET = process.env.FOODTRAIL_SECRET || DEV_SECRET;
const COOKIE = "ft_token";

export interface AuthedRequest extends Request {
  userId?: number;
}

interface TokenPayload {
  uid: number;
  // Sessieversie: wordt opgehoogd bij wachtwoordwijziging of "overal uitloggen",
  // waarmee alle eerder uitgegeven tokens ongeldig worden.
  tv?: number;
}

export function signToken(userId: number): string {
  const row = db.prepare("SELECT token_version FROM users WHERE id = ?").get(userId) as
    | { token_version: number }
    | undefined;
  return jwt.sign({ uid: userId, tv: row?.token_version ?? 0 }, SECRET, { expiresIn: "30d" });
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: "lax", secure: IS_PROD });
}

// Geeft de user-id terug als het token geldig is én de sessieversie nog klopt.
function verify(token: string | undefined): number | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, SECRET) as TokenPayload;
    const row = db.prepare("SELECT token_version FROM users WHERE id = ?").get(payload.uid) as
      | { token_version: number }
      | undefined;
    if (!row || (payload.tv ?? 0) !== row.token_version) return null;
    return payload.uid;
  } catch {
    return null;
  }
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const uid = verify(req.cookies?.[COOKIE]);
  if (uid === null) return res.status(401).json({ error: "Niet ingelogd" });
  req.userId = uid;
  next();
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const uid = verify(req.cookies?.[COOKIE]);
  if (uid !== null) req.userId = uid;
  next();
}

// Maakt alle bestaande sessies van deze gebruiker ongeldig.
export function revokeSessions(userId: number) {
  db.prepare("UPDATE users SET token_version = token_version + 1 WHERE id = ?").run(userId);
}
