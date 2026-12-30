// Aplica las migraciones pendientes de `migrations/`, en orden alfabético.
// `npm run migrate -- down` revierte la última. Lo ejecuta una persona.
import { readFile, readdir } from "node:fs/promises";
import { getPool } from "../lib/db.ts";
import { parseMigration } from "../lib/migrations.ts";

const directory = new URL("../migrations/", import.meta.url);

async function readMigration(name: string) {
  return parseMigration(await readFile(new URL(name, directory), "utf8"));
}

async function main() {
  const command = process.argv[2] ?? "up";
  if (command !== "up" && command !== "down") {
    throw new Error(`Comando desconocido: ${command}. Usa "up" o "down".`);
  }

  const pool = getPool();
  const client = await pool.connect();
  try {
    // Todo o nada: si una migración falla, no se aplica ninguna.
    await client.query("BEGIN");
    // Evita que dos ejecuciones simultáneas apliquen lo mismo.
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext('mesaenpunto:migrations'))",
    );
    await client.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
    );
    const { rows } = await client.query<{ name: string }>(
      "SELECT name FROM schema_migrations",
    );
    const applied = rows.map((row) => row.name).sort();

    if (command === "down") {
      const last = applied.at(-1);
      if (last) {
        await client.query((await readMigration(last)).down);
        await client.query("DELETE FROM schema_migrations WHERE name = $1", [
          last,
        ]);
      }
      await client.query("COMMIT");
      console.log(last ? `Revertida: ${last}` : "Nada que revertir.");
      return;
    }

    const files = (await readdir(directory)).filter((f) => f.endsWith(".sql"));
    const pending = files.filter((f) => !applied.includes(f)).sort();
    for (const name of pending) {
      await client.query((await readMigration(name)).up);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [
        name,
      ]);
    }
    await client.query("COMMIT");
    console.log(
      pending.length
        ? `Aplicadas: ${pending.join(", ")}`
        : "No hay migraciones pendientes.",
    );
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
