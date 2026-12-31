import { isIP } from "node:net";
import { errorResponse } from "./api.ts";

// Los intentos viven en la memoria del proceso: alcanza para un solo servidor,
// no guarda direcciones IP en la base y se reinicia con la aplicación.

/**
 * Dirección IP del cliente. Toma la última de `X-Forwarded-For`, la que agrega
 * el proxy: las anteriores las puede inventar el cliente. Sin un proxy delante,
 * Next.js solo completa el encabezado si falta, y se podría falsear.
 */
export function clientIp(request: Request): string {
  const last = request.headers.get("x-forwarded-for")?.split(",").at(-1);
  const ip = (last ?? "").trim().replace(/^::ffff:(?=\d+\.)/i, "");
  if (isIP(ip) !== 6) return isIP(ip) ? ip : "unknown";
  // Una conexión IPv6 suele tener un bloque /64 entero: cuenta como una sola.
  const [head, tail] = ip.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const zeros = Array<string>(Math.max(8 - start.length - end.length, 0));
  return [...start, ...zeros.fill("0"), ...end]
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":");
}

type Attempt =
  /** `release` devuelve el intento, si al final no cuenta. */
  { ok: true; release: () => void } | { ok: false; retryAfter: number };

/** Hasta `limit` intentos por clave en los últimos `windowMs`. */
export function createRateLimiter(limit: number, windowMs: number) {
  const attempts = new Map<string, { at: number }[]>();
  let lastCleanup = 0;

  return {
    /** Cuenta el intento antes de hacerlo, para frenar también los simultáneos. */
    take(key: string): Attempt {
      const now = Date.now();
      const isRecent = ({ at }: { at: number }) => at > now - windowMs;
      if (now - lastCleanup >= windowMs) {
        lastCleanup = now;
        for (const [other, list] of attempts) {
          if (!list.some(isRecent)) attempts.delete(other);
        }
      }

      const recent = (attempts.get(key) ?? []).filter(isRecent);
      attempts.set(key, recent);
      if (recent.length >= limit) {
        const wait = recent[0].at + windowMs - now;
        return { ok: false, retryAfter: Math.ceil(wait / 1000) };
      }
      const attempt = { at: now };
      recent.push(attempt);
      return {
        ok: true,
        release: () => {
          const list = attempts.get(key);
          const index = list?.indexOf(attempt) ?? -1;
          if (index >= 0) list?.splice(index, 1);
        },
      };
    },
  };
}

export function tooManyRequests(retryAfter: number, message: string) {
  const response = errorResponse(429, "too_many_requests", message);
  response.headers.set("Retry-After", String(retryAfter));
  return response;
}
