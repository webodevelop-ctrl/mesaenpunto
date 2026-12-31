// Carga los datos de demo si la base está vacía. Se ejecuta en AWS cada vez que
// inicia el servicio, después de las migraciones. Nunca borra datos existentes.
import { todayInParis } from "../lib/dates.ts";
import { getPool, withTransaction } from "../lib/db.ts";
import { seedIfEmpty } from "../lib/demo-data.ts";

async function main() {
  try {
    const seeded = await withTransaction((client) =>
      seedIfEmpty(client, todayInParis()),
    );
    console.log(
      seeded
        ? "Base vacía: se cargaron los datos de demo."
        : "La base ya tiene datos: no se cambió nada.",
    );
  } finally {
    await getPool().end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
