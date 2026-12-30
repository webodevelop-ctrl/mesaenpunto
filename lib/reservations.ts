import { randomInt } from "node:crypto";
import { getPool } from "./db.ts";
import type { NewReservation, Status } from "./reservation-input.ts";

export type Reservation = NewReservation & {
  id: number;
  reference: string;
  status: Status;
  createdAt: Date;
  updatedAt: Date;
};

const COLUMNS = `id, reference, date, to_char(time, 'HH24:MI') AS time,
  party_size AS "partySize", name, email, phone, source, status,
  created_at AS "createdAt", updated_at AS "updatedAt"`;

// Sin 0, O, 1 ni I, que se confunden al dictarlos por teléfono.
const REFERENCE_CHARACTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const REFERENCE_ATTEMPTS = 5;

export function createReference(): string {
  return Array.from(
    { length: 6 },
    () => REFERENCE_CHARACTERS[randomInt(REFERENCE_CHARACTERS.length)],
  ).join("");
}

/**
 * Desde qué estados se llega a cada uno. Solo se cancela una reserva `booked`,
 * y una cancelada no cambia más.
 */
const ALLOWED_FROM: Record<Status, Status[]> = {
  booked: ["booked", "arrived", "no_show"],
  arrived: ["booked", "arrived", "no_show"],
  no_show: ["booked", "arrived", "no_show"],
  cancelled: ["booked"],
};

export async function listReservations(date: string): Promise<Reservation[]> {
  const { rows } = await getPool().query<Reservation>(
    `SELECT ${COLUMNS} FROM reservations WHERE date = $1
     ORDER BY reservations.time, id`,
    [date],
  );
  return rows;
}

export async function findReservation(
  id: number,
): Promise<Reservation | undefined> {
  const { rows } = await getPool().query<Reservation>(
    `SELECT ${COLUMNS} FROM reservations WHERE id = $1`,
    [id],
  );
  return rows[0];
}

// PENDIENTE: la regla del cupo (reglas 5 a 9 de la sección 3 de SPEC.md). Hasta
// entonces, esta función acepta reservas aunque no queden lugares.
export async function createReservation(
  input: NewReservation,
): Promise<Reservation> {
  for (let attempt = 0; attempt < REFERENCE_ATTEMPTS; attempt++) {
    const { rows } = await getPool().query<Reservation>(
      `INSERT INTO reservations
         (reference, date, time, party_size, name, email, phone, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (reference) DO NOTHING RETURNING ${COLUMNS}`,
      [
        createReference(),
        input.date,
        input.time,
        input.partySize,
        input.name,
        input.email,
        input.phone,
        input.source,
      ],
    );
    if (rows[0]) return rows[0];
  }
  throw new Error("No se pudo generar una referencia única.");
}

/**
 * Cambia el estado. La condición va en el mismo `UPDATE`, para que dos cambios
 * simultáneos no se salten las reglas.
 */
export async function updateStatus(
  id: number,
  status: Status,
): Promise<Reservation | "not_found" | "not_allowed"> {
  const { rows } = await getPool().query<Reservation>(
    `UPDATE reservations SET status = $2, updated_at = now()
     WHERE id = $1 AND status = ANY($3::text[]) RETURNING ${COLUMNS}`,
    [id, status, ALLOWED_FROM[status]],
  );
  if (rows[0]) return rows[0];
  return (await findReservation(id)) ? "not_allowed" : "not_found";
}

/** Devuelve `false` si la reserva no existe. */
export async function deleteReservation(id: number): Promise<boolean> {
  const { rows } = await getPool().query(
    "DELETE FROM reservations WHERE id = $1 RETURNING id",
    [id],
  );
  return rows.length > 0;
}
