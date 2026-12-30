export type ApiResult<T> =
  | { ok: true; data: T }
  /** `status` es 0 si no hubo respuesta. */
  | { ok: false; status: number; message: string };

const NO_CONNECTION =
  "No hay conexión con el servidor. Revisa la red e inténtalo de nuevo.";
const GENERIC_ERROR = "Algo falló en el servidor. Inténtalo de nuevo.";
const TIMEOUT_MS = 8000;

/** Llama a la API desde el navegador. Nunca lanza un error. */
export async function callApi<T>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" = "GET",
  body?: unknown,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      method,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    const data = await response.json().catch(() => null);
    if (response.ok) return { ok: true, data };
    return {
      ok: false,
      status: response.status,
      message: data?.error?.message ?? GENERIC_ERROR,
    };
  } catch {
    return { ok: false, status: 0, message: NO_CONNECTION };
  }
}
