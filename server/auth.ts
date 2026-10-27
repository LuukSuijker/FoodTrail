import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

// In productie: zet FOODTRAIL_SECRET als omgevingsvariabele.
const SECRET = process.env.FOODTRAIL_SECRET || "foodtrail-dev-secret-change-me";
const COOKIE = "ft_token";

export interface AuthedRequest extends Request {
  userId?: number;
}

export function signToken(userId: number): string {
  return jwt.sign({ uid: userId }, SECRET, { expiresIn: "30d" });
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(COOKIE);
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (!token) return res.status(401).json({ error: "Niet ingelogd" });
  try {
    const payload = jwt.verify(token, SECRET) as { uid: number };
    req.userId = payload.uid;
    next();
  } catch {
    return res.status(401).json({ error: "Sessie verlopen" });
  }
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const payload = jwt.verify(token, SECRET) as { uid: number };
      req.userId = payload.uid;
    } catch {
      /* ignore */
    }
  }
  next();
}
