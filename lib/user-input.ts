import type { Result } from "./input.ts";

type Field = "name" | "email" | "password";

const rules: Record<
  Field,
  {
    normalize: (value: string) => string;
    isValid: (value: string) => boolean;
    message: string;
  }
> = {
  name: {
    normalize: (value) => value.trim(),
    isValid: (value) => value.length >= 1 && value.length <= 100,
    message: "El nombre es obligatorio y admite hasta 100 caracteres.",
  },
  email: {
    normalize: (value) => value.trim().toLowerCase(),
    isValid: (value) =>
      value.length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value),
    message: "El correo no es válido.",
  },
  password: {
    normalize: (value) => value,
    isValid: (value) => value.length >= 12 && value.length <= 128,
    message: "La contraseña debe tener entre 12 y 128 caracteres.",
  },
};

/** Normaliza y valida un solo campo. */
export function parseField(field: Field, value: unknown): Result<string> {
  const rule = rules[field];
  const text = typeof value === "string" ? rule.normalize(value) : null;
  // PostgreSQL no admite el carácter nulo en un texto.
  if (text === null || text.includes("\0") || !rule.isValid(text)) {
    return { ok: false, message: rule.message };
  }
  return { ok: true, data: text };
}

function parseFields<F extends Field>(
  body: unknown,
  allowed: readonly F[],
): Result<Partial<Record<F, string>>> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, message: "El cuerpo debe ser un objeto JSON." };
  }
  const data: Partial<Record<F, string>> = {};
  for (const [key, value] of Object.entries(body)) {
    const field = allowed.find((name) => name === key);
    if (!field) {
      return { ok: false, message: "El cuerpo tiene un campo no permitido." };
    }
    const text = parseField(field, value);
    if (!text.ok) return text;
    data[field] = text.data;
  }
  return { ok: true, data };
}

export function parseNewUser(body: unknown): Result<Record<Field, string>> {
  const result = parseFields(body, ["name", "email", "password"]);
  if (!result.ok) return result;
  const { name, email, password } = result.data;
  if (name === undefined) return { ok: false, message: rules.name.message };
  if (email === undefined) return { ok: false, message: rules.email.message };
  if (password === undefined) {
    return { ok: false, message: rules.password.message };
  }
  return { ok: true, data: { name, email, password } };
}

/**
 * Datos para iniciar sesión. La contraseña no se mide contra el mínimo: aquí
 * solo importa si coincide.
 */
export function parseCredentials(
  body: unknown,
): Result<{ email: string; password: string }> {
  if (typeof body === "object" && body !== null) {
    const { email, password } = body as Record<string, unknown>;
    if (
      typeof email === "string" &&
      typeof password === "string" &&
      !email.includes("\0") &&
      email.length <= 254 &&
      password.length <= 128
    ) {
      const normalized = rules.email.normalize(email);
      if (normalized && password) {
        return { ok: true, data: { email: normalized, password } };
      }
    }
  }
  return { ok: false, message: "Escribe tu correo y tu contraseña." };
}

/** La contraseña no se cambia por la API: se restablece por línea de comandos. */
export function parseUserChanges(
  body: unknown,
): Result<{ name?: string; email?: string }> {
  const result = parseFields(body, ["name", "email"]);
  if (result.ok && Object.keys(result.data).length === 0) {
    return { ok: false, message: "Indica el nombre o el correo que cambia." };
  }
  return result;
}
