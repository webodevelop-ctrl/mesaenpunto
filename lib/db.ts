import { Pool, types, type PoolClient } from "pg";

// Una columna `date` es un día de París: se lee como texto (`YYYY-MM-DD`),
// porque un objeto `Date` podría cambiarla de día.
types.setTypeParser(types.builtins.DATE, (value) => value);

// En desarrollo, Next.js recarga los módulos: el pool vive en `globalThis`
// para que siga habiendo uno solo.
const globalForDb = globalThis as typeof globalThis & { dbPool?: Pool };

/** Devuelve el único pool; lo crea en el primer uso, no al importar el módulo. */
export function getPool(): Pool {
  if (!globalForDb.dbPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("Falta la variable de entorno DATABASE_URL.");
    }
    const pool = new Pool({ connectionString });
    // Sin este manejador, un error en una conexión inactiva detiene el proceso.
    pool.on("error", (error) => {
      console.error("Error en una conexión inactiva:", error.message);
    });
    globalForDb.dbPool = pool;
  }
  return globalForDb.dbPool;
}

/** Ejecuta `run` en una transacción; si lanza un error, no se guarda nada. */
export async function withTransaction<T>(
  run: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  let failure: Error | undefined;
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    // Si tampoco se puede revertir, la conexión se descarta.
    await client.query("ROLLBACK").catch((cause: Error) => {
      failure = cause;
    });
    throw error;
  } finally {
    client.release(failure);
  }
}
