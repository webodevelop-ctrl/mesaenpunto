import { createHash, randomBytes, randomInt } from "node:crypto";
import { freeSeats } from "./booking-rule.ts";
import { isoWeekday } from "./dates.ts";
import { getPool, withTransaction } from "./db.ts";
import type { NewReservation, Status } from "./reservation-input.ts";
import { DINNER_TIMES, LUNCH_TIMES } from "./schedule.ts";

/** Resultado del último correo de una reserva. */
export type EmailStatus = "sent" | "failed";

export type Reservation = NewReservation & {
  id: number;
  reference: string;
  status: Status;
  emailStatus: EmailStatus | null;
  createdAt: Date;
  updatedAt: Date;
};

const COLUMNS = `id, reference, date, to_char(time, 'HH24:MI') AS time,
  party_size AS "partySize", name, email, phone, source, status,
  email_status AS "emailStatus", created_at AS "createdAt", updated_at AS "updatedAt"`;

// Sin 0, O, 1 ni I, que se confunden al dictarlos por teléfono.
const REFERENCE_CHARACTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const REFERENCE_ATTEMPTS = 5;

/** Reservas en línea activas, desde hoy, por dirección de correo. */
export const MAX_FUTURE_PER_EMAIL = 3;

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

/** Lugares libres de cada horario de un día; 0 si el horario ya no existe. */
export async function listAvailability(
  date: string,
): Promise<{ time: string; free: number }[]> {
  const [slots, reservations] = await Promise.all([
    getPool().query<{ time: string; seats: number }>(
      `SELECT to_char(time, 'HH24:MI') AS time, seats FROM slots
       WHERE weekday = $1`,
      [isoWeekday(date)],
    ),
    getPool().query<Pick<Reservation, "time" | "partySize" | "status">>(
      `SELECT to_char(time, 'HH24:MI') AS time, party_size AS "partySize",
         status
       FROM reservations WHERE date = $1`,
      [date],
    ),
  ]);
  return [...LUNCH_TIMES, ...DINNER_TIMES].map((time) => ({
    time,
    free: freeSeats(
      slots.rows.find((slot) => slot.time === time)?.seats ?? 0,
      reservations.rows.filter((reservation) => reservation.time === time),
    ),
  }));
}

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/**
 * Devuelve, sin guardar nada, `"no_seats"` si el grupo no cabe o
 * `"too_many_for_email"` si reserva en línea y ese correo ya llegó al máximo.
 * `today` es de París. El token del
 * enlace para cancelar solo existe si hay correo, y solo aquí: en la base queda
 * su hash.
 */
export function createReservation(
  input: NewReservation,
  today: string,
): Promise<
  | { reservation: Reservation; cancelToken: string | null }
  | "no_seats"
  | "too_many_for_email"
> {
  const cancelToken = input.email
    ? randomBytes(32).toString("base64url")
    : null;
  return withTransaction(async (client) => {
    if (input.source === "online") {
      // Las reservas simultáneas del mismo correo esperan aquí. Como abajo, la
      // cuenta va en otra consulta, para que vea las que se guardaron.
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
        [`mesaenpunto:email:${input.email}`],
      );
      const { rows } = await client.query<{ count: number }>(
        `SELECT count(*)::integer AS count FROM reservations
         WHERE email = $1 AND status = 'booked' AND date >= $2`,
        [input.email, today],
      );
      if (rows[0].count >= MAX_FUTURE_PER_EMAIL) return "too_many_for_email";
    }

    // El bloqueo hace esperar a las demás reservas de este horario. La suma va
    // en otra consulta, para que vea las que se guardaron durante la espera.
    const { rows: slots } = await client.query<{ seats: number }>(
      "SELECT seats FROM slots WHERE weekday = $1 AND time = $2 FOR UPDATE",
      [isoWeekday(input.date), input.time],
    );
    if (!slots[0]) return "no_seats";
    const { rows: reservations } = await client.query<
      Pick<Reservation, "partySize" | "status">
    >(
      `SELECT party_size AS "partySize", status FROM reservations
       WHERE date = $1 AND time = $2`,
      [input.date, input.time],
    );
    if (input.partySize > freeSeats(slots[0].seats, reservations)) {
      return "no_seats";
    }

    for (let attempt = 0; attempt < REFERENCE_ATTEMPTS; attempt++) {
      const { rows } = await client.query<Reservation>(
        `INSERT INTO reservations
           (reference, date, time, party_size, name, email, phone, source,
            cancel_token_hash)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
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
          cancelToken && hashToken(cancelToken),
        ],
      );
      if (rows[0]) return { reservation: rows[0], cancelToken };
    }
    throw new Error("No se pudo generar una referencia única.");
  });
}

/**
 * Cambia el estado. Las condiciones van en el mismo `UPDATE`, para que dos
 * cambios simultáneos no se salten las reglas. `today` es de París: "Llegó" y
 * "No llegó" se marcan desde el día de la reserva, nunca antes.
 */
export async function updateStatus(
  id: number,
  status: Status,
  today: string,
): Promise<Reservation | "not_found" | "not_allowed"> {
  const lastDay = status === "arrived" || status === "no_show" ? today : null;
  const { rows } = await getPool().query<Reservation>(
    `UPDATE reservations SET status = $2, updated_at = now()
     WHERE id = $1 AND status = ANY($3::text[])
       AND ($4::date IS NULL OR date <= $4::date)
     RETURNING ${COLUMNS}`,
    [id, status, ALLOWED_FROM[status], lastDay],
  );
  if (rows[0]) return rows[0];
  return (await findReservation(id)) ? "not_allowed" : "not_found";
}

export async function setEmailStatus(
  id: number,
  status: EmailStatus,
): Promise<void> {
  await getPool().query(
    "UPDATE reservations SET email_status = $2 WHERE id = $1",
    [id, status],
  );
}

export async function findReservationByToken(
  token: string,
): Promise<Reservation | undefined> {
  const { rows } = await getPool().query<Reservation>(
    `SELECT ${COLUMNS} FROM reservations WHERE cancel_token_hash = $1`,
    [hashToken(token)],
  );
  return rows[0];
}

/** El cliente cancela hasta el día de la reserva, incluido. */
export async function cancelByToken(
  token: string,
  today: string,
): Promise<Reservation | "not_found" | "not_allowed"> {
  const { rows } = await getPool().query<Reservation>(
    `UPDATE reservations SET status = 'cancelled', updated_at = now()
     WHERE cancel_token_hash = $1 AND status = 'booked' AND date >= $2
     RETURNING ${COLUMNS}`,
    [hashToken(token), today],
  );
  if (rows[0]) return rows[0];
  return (await findReservationByToken(token)) ? "not_allowed" : "not_found";
}

/** Devuelve `false` si la reserva no existe. */
export async function deleteReservation(id: number): Promise<boolean> {
  const { rows } = await getPool().query(
    "DELETE FROM reservations WHERE id = $1 RETURNING id",
    [id],
  );
  return rows.length > 0;
}
