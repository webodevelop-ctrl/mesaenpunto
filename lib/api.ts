/** Respuesta de error con el formato común de la API. */
export function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

export function unauthorized() {
  return errorResponse(401, "unauthorized", "Inicia sesión para continuar.");
}

/** Lee el cuerpo JSON; devuelve `undefined` si no es JSON válido. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

/** Convierte un id de la URL en un `integer` de PostgreSQL, o `null`. */
export function parseId(value: string): number | null {
  if (!/^[1-9]\d{0,9}$/.test(value)) return null;
  const id = Number(value);
  return id <= 2_147_483_647 ? id : null;
}
