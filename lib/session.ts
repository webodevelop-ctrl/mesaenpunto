import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { findUser, type User } from "./users.ts";

export const SESSION_COOKIE = "session";

const SESSION_HOURS = 12;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

function sign(payload: string): Buffer {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET debe tener al menos 32 caracteres.");
  }
  return createHmac("sha256", secret).update(payload).digest();
}

/** Crea el valor de la cookie: `<id>.<vencimiento en ms>.<firma>`. */
export function createSessionToken(userId: number, expiresAt: Date): string {
  const payload = `${userId}.${expiresAt.getTime()}`;
  return `${payload}.${sign(payload).toString("base64url")}`;
}

function readSessionToken(token: string): number | null {
  const match = /^((\d+)\.(\d+))\.([\w-]+)$/.exec(token);
  if (!match) return null;
  const [, payload, userId, expiresAt, signature] = match;
  const expected = sign(payload);
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }
  return Number(expiresAt) > Date.now() ? Number(userId) : null;
}

export function setSessionCookie(response: NextResponse, userId: number) {
  const expires = new Date(Date.now() + SESSION_HOURS * 3_600_000);
  response.cookies.set(SESSION_COOKIE, createSessionToken(userId, expires), {
    ...cookieOptions,
    expires,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
}

/**
 * Devuelve la persona con sesión válida, si su cuenta todavía existe.
 * Recibe las cookies de una solicitud o las de `next/headers`.
 */
export async function getSessionUser(source: {
  cookies: Pick<NextRequest["cookies"], "get">;
}): Promise<User | undefined> {
  const token = source.cookies.get(SESSION_COOKIE)?.value;
  const userId = token ? readSessionToken(token) : null;
  return userId === null ? undefined : findUser(userId);
}
