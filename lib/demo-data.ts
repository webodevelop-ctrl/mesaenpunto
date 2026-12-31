import { Client, type PoolClient } from "pg";
import { addDays, isoWeekday } from "./dates.ts";
import { hashPassword } from "./password.ts";
import type { NewReservation, Status } from "./reservation-input.ts";
import { createReference } from "./reservations.ts";
import { DINNER_TIMES, LUNCH_TIMES, WEEKDAYS } from "./schedule.ts";

// Pública y más corta que el mínimo de las cuentas reales: solo para la demo.
export const DEMO_USER = {
  name: "Demo",
  email: "demo@example.com",
  password: "demo1234",
};

const DEMO_SEATS = 10;

export type DemoReservation = NewReservation & { status: Status };

/** Los próximos días de atención, desde `today` incluido. */
export function nextOpenDays(today: string, count: number): string[] {
  const days: string[] = [];
  for (let day = today; days.length < count; day = addDays(day, 1)) {
    if (WEEKDAYS.includes(isoWeekday(day))) days.push(day);
  }
  return days;
}

/** Datos ficticios: correos `@example.com` y teléfonos que no existen. */
export function buildDemoReservations(today: string): DemoReservation[] {
  const [first, second] = nextOpenDays(today, 2);
  const online = { source: "online", status: "booked" } as const;
  const byPhone = { source: "phone", status: "booked", email: null } as const;

  return [
    // Primer día, 12:30: 10 lugares ocupados, lleno. "No llegó" también ocupa.
    {
      ...online,
      date: first,
      time: "12:30",
      partySize: 4,
      name: "Camila Torres",
      email: "camila@example.com",
      phone: "01 99 00 10 01",
      status: "arrived",
    },
    {
      ...online,
      date: first,
      time: "12:30",
      partySize: 4,
      name: "Julien Moreau",
      email: "julien@example.com",
      phone: "01 99 00 10 02",
    },
    {
      ...byPhone,
      date: first,
      time: "12:30",
      partySize: 2,
      name: "Inés Rojas",
      phone: "01 99 00 10 03",
      status: "no_show",
    },
    // Primer día, 19:30: cancelada, no ocupa lugares.
    {
      ...online,
      date: first,
      time: "19:30",
      partySize: 3,
      name: "Mateo Silva",
      email: "mateo@example.com",
      phone: "01 99 00 10 04",
      status: "cancelled",
    },
    // Primer día, 20:00: 6 lugares ocupados, quedan 4.
    {
      ...online,
      date: first,
      time: "20:00",
      partySize: 4,
      name: "Sofía Herrera",
      email: "sofia@example.com",
      phone: "01 99 00 10 05",
    },
    {
      ...byPhone,
      date: first,
      time: "20:00",
      partySize: 2,
      name: "Claire Dubois",
      phone: "01 99 00 10 06",
    },
    // Segundo día.
    {
      ...online,
      date: second,
      time: "12:00",
      partySize: 2,
      name: "Andrés Molina",
      email: "andres@example.com",
      phone: "01 99 00 10 07",
    },
    {
      ...byPhone,
      date: second,
      time: "13:00",
      partySize: 5,
      name: "Lucía Paredes",
      email: "lucia@example.com",
      phone: "01 99 00 10 08",
    },
    {
      ...online,
      date: second,
      time: "19:30",
      partySize: 8,
      name: "Hugo Lefèvre",
      email: "hugo@example.com",
      phone: "01 99 00 10 09",
    },
    {
      ...byPhone,
      date: second,
      time: "20:30",
      partySize: 3,
      name: "Valentina Cruz",
      phone: "01 99 00 10 10",
    },
  ];
}

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1", "[::1]"];

/**
 * Lanza un error si la base no está en esta computadora. Pregunta el servidor
 * a `pg`, sin conectarse: la URL también puede cambiarlo con `?host=`.
 */
export function assertLocalDatabase(env: {
  DATABASE_URL?: string;
  NODE_ENV?: string;
}): void {
  if (env.NODE_ENV === "production") {
    throw new Error("Los datos de demo no se cargan en producción.");
  }
  if (!env.DATABASE_URL) {
    throw new Error("Falta la variable de entorno DATABASE_URL.");
  }
  const { host } = new Client({ connectionString: env.DATABASE_URL });
  // Una ruta es un socket de esta computadora.
  if (!LOCAL_HOSTS.includes(host) && !host.startsWith("/")) {
    throw new Error(
      `Los datos de demo solo se cargan en una base local, y DATABASE_URL apunta a "${host}". No se cambió nada.`,
    );
  }
}

/** Restablece todo. Borra TODAS las reservas, no solo las de demo. */
export async function resetDemoData(
  client: Pick<PoolClient, "query">,
  today: string,
): Promise<DemoReservation[]> {
  await client.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE
     SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash`,
    [DEMO_USER.name, DEMO_USER.email, await hashPassword(DEMO_USER.password)],
  );

  // También repone un horario eliminado.
  await client.query(
    `INSERT INTO slots (weekday, time, seats)
     SELECT weekday, slot_time, $3
     FROM unnest($1::integer[]) AS weekday
     CROSS JOIN unnest($2::time[]) AS slot_time
     ON CONFLICT (weekday, time) DO UPDATE SET seats = EXCLUDED.seats`,
    [WEEKDAYS, [...LUNCH_TIMES, ...DINNER_TIMES], DEMO_SEATS],
  );

  await client.query("DELETE FROM reservations");
  const reservations = buildDemoReservations(today);
  for (const reservation of reservations) {
    await client.query(
      `INSERT INTO reservations
         (reference, date, time, party_size, name, email, phone, source, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        createReference(),
        reservation.date,
        reservation.time,
        reservation.partySize,
        reservation.name,
        reservation.email,
        reservation.phone,
        reservation.source,
        reservation.status,
      ],
    );
  }
  return reservations;
}

/**
 * Carga los datos de demo solo si no hay cuentas ni reservas; si hay alguna, no
 * cambia nada. Los horarios no cuentan: los carga una migración.
 */
export async function seedIfEmpty(
  client: Pick<PoolClient, "query">,
  today: string,
): Promise<boolean> {
  // En un despliegue pueden iniciarse dos copias a la vez: la segunda espera.
  await client.query(
    "SELECT pg_advisory_xact_lock(hashtext('mesaenpunto:demo-data'))",
  );
  const { rows } = await client.query<{ empty: boolean }>(
    `SELECT NOT EXISTS (SELECT FROM users)
        AND NOT EXISTS (SELECT FROM reservations) AS empty`,
  );
  if (!rows[0].empty) return false;
  await resetDemoData(client, today);
  return true;
}
