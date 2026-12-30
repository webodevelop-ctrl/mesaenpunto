export type Result<T> = { ok: true; data: T } | { ok: false; message: string };

const MAX_INTEGER = 2_147_483_647;

export function invalid(message: string) {
  return { ok: false, message } as const;
}

/** Comprueba que sea un objeto y que no tenga campos desconocidos. */
export function readObject(
  value: unknown,
  allowed: string[],
): Result<Record<string, unknown>> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return invalid("El cuerpo no tiene el formato esperado.");
  }
  if (Object.keys(value).some((key) => !allowed.includes(key))) {
    return invalid("El cuerpo tiene un campo no permitido.");
  }
  return { ok: true, data: value as Record<string, unknown> };
}

/** Un entero desde `min` que cabe en un `integer` de PostgreSQL. */
export function isIntegerFrom(min: number, value: unknown): value is number {
  return (
    Number.isInteger(value) &&
    Number(value) >= min &&
    Number(value) <= MAX_INTEGER
  );
}
