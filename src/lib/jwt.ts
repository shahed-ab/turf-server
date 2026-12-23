import type { Response } from "express";
import jwt from "jsonwebtoken";

export const AUTH_COOKIE_NAME = "token";
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getJwtSecret(): string {
  return process.env.JWT_SECRET || "turfbook-dev-secret";
}

export interface JwtPayload {
  userId: string;
}

export function signAuthToken(userId: string): string {
  return jwt.sign({ userId }, getJwtSecret(), { expiresIn: "7d" });
}

export function verifyAuthToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, getJwtSecret());
  if (typeof decoded !== "object" || decoded === null || !("userId" in decoded)) {
    throw new Error("Invalid token payload");
  }
  return { userId: String(decoded.userId) };
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: TOKEN_TTL_MS,
    path: "/",
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}
