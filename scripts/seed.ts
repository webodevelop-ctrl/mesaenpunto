// Restablece los datos de demo. Lo ejecuta una persona.
// Atención: borra TODAS las reservas de la base que indica DATABASE_URL.
import { todayInParis } from "../lib/dates.ts";
import { getPool, withTransaction } from "../lib/db.ts";
import { DEMO_USER, resetDemoData } from "../lib/demo-data.ts";

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Los datos de demo no se cargan en producción.");
  }
  const pool = getPool();
  try {
    // Todo o nada: si algo falla, los datos anteriores se conservan.
    const reservations = await withTransaction((client) =>
      resetDemoData(client, todayInParis()),
    );
    const days = [...new Set(reservations.map(({ date }) => date))];
    console.log(`Cuenta de demo: ${DEMO_USER.email} / ${DEMO_USER.password}`);
    console.log("Horarios: todos con 10 lugares");
    console.log(`Reservas: ${reservations.length} (${days.join(" y ")})`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
