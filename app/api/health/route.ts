import { errorResponse } from "@/lib/api";
import { getPool } from "@/lib/db";

// Se consulta en cada solicitud, nunca durante el build.
export const dynamic = "force-dynamic";

const TIMEOUT_MS = 3_000;

/** Lanza un error si la base no responde a tiempo, también al conectar. */
async function checkDatabase() {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Sin respuesta en ${TIMEOUT_MS} ms.`)),
      TIMEOUT_MS,
    );
  });
  try {
    await Promise.race([getPool().query("SELECT 1"), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Pública: dice si la app y la base responden, sin detallar la falla. */
export async function GET() {
  let response: Response;
  try {
    await checkDatabase();
    response = Response.json({ status: "ok" });
  } catch (error) {
    console.error("La base de datos no responde:", error);
    response = errorResponse(
      503,
      "unavailable",
      "El servicio no está disponible.",
    );
  }
  response.headers.set("Cache-Control", "no-store");
  return response;
}
