export type Migration = { up: string; down: string };

/** Separa los bloques `-- up` y `-- down` de un archivo de migración. */
export function parseMigration(sql: string): Migration {
  const match =
    /^-- up[ \t]*\r?\n([\s\S]*?)^-- down[ \t]*(?:\r?\n|$)([\s\S]*)$/m.exec(sql);
  if (!match) {
    throw new Error(
      "La migración necesita un bloque `-- up` y, después, un bloque `-- down`.",
    );
  }
  return { up: match[1].trim(), down: match[2].trim() };
}
