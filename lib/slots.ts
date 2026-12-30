import { getPool, withTransaction } from "./db.ts";
import type { SeatsChange } from "./slot-input.ts";

/** Cupo semanal de un horario. `weekday` es ISO; `time`, `HH:MM`. */
export type Slot = { id: number; weekday: number; time: string; seats: number };

const COLUMNS = "id, weekday, to_char(time, 'HH24:MI') AS time, seats";

export async function listSlots(): Promise<Slot[]> {
  const { rows } = await getPool().query<Slot>(
    `SELECT ${COLUMNS} FROM slots ORDER BY weekday, slots.time`,
  );
  return rows;
}

export async function findSlot(id: number): Promise<Slot | undefined> {
  const { rows } = await getPool().query<Slot>(
    `SELECT ${COLUMNS} FROM slots WHERE id = $1`,
    [id],
  );
  return rows[0];
}

/** Devuelve `undefined` si ese día y hora ya existen. */
export async function createSlot(
  input: Omit<Slot, "id">,
): Promise<Slot | undefined> {
  const { rows } = await getPool().query<Slot>(
    `INSERT INTO slots (weekday, time, seats) VALUES ($1, $2, $3)
     ON CONFLICT (weekday, time) DO NOTHING RETURNING ${COLUMNS}`,
    [input.weekday, input.time, input.seats],
  );
  return rows[0];
}

export async function updateSeats(
  id: number,
  seats: number,
): Promise<Slot | undefined> {
  const { rows } = await getPool().query<Slot>(
    `UPDATE slots SET seats = $2 WHERE id = $1 RETURNING ${COLUMNS}`,
    [id, seats],
  );
  return rows[0];
}

/** Cambia todos los cupos o, si falta algún horario, ninguno (`false`). */
export function updateManySeats(changes: SeatsChange[]): Promise<boolean> {
  const ids = changes.map((change) => change.id);
  return withTransaction(async (client) => {
    // Bloquea siempre en el mismo orden, para que dos cambios simultáneos no
    // se esperen entre sí.
    const { rows } = await client.query(
      "SELECT id FROM slots WHERE id = ANY($1::integer[]) ORDER BY id FOR UPDATE",
      [ids],
    );
    if (rows.length !== ids.length) return false;
    await client.query(
      `UPDATE slots SET seats = change.seats
       FROM unnest($1::integer[], $2::integer[]) AS change (id, seats)
       WHERE slots.id = change.id`,
      [ids, changes.map((change) => change.seats)],
    );
    return true;
  });
}

/** Devuelve `false` si el horario no existe. */
export async function deleteSlot(id: number): Promise<boolean> {
  const { rows } = await getPool().query(
    "DELETE FROM slots WHERE id = $1 RETURNING id",
    [id],
  );
  return rows.length > 0;
}
