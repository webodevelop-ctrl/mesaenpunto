import { randomUUID } from "node:crypto";
import { test as base, expect, type APIRequestContext } from "@playwright/test";

// Apoyo para los recorridos que usan la base y el correo locales. Cada test
// reserva con un correo que solo él usa y, al terminar, pase lo que pase,
// cancela todo lo que reservó.

// Más de un mes por delante, con un día de margen antes del límite de 60.
const FIRST_DAY = 32;
const LAST_DAY = 59;
// Cuántos tests pueden correr a la vez sin compartir un día.
const DAY_GROUPS = 12;
// Tests que piden un día en cada proyecto.
const TESTS_WITH_DAY = 2;

type Slot = { date: string; time: string; seats: number };

export type Booking = {
  email: string;
  /** Sesión del personal, para consultar el estado de las reservas. */
  staff: APIRequestContext;
  /**
   * Un horario sin ninguna reserva, en una fecha lejana. `testIndex` separa los
   * días de cada test.
   */
  findFreeSlot: (testIndex: number) => Promise<Slot>;
  freeSeats: (slot: Slot) => Promise<number>;
  /** Anota una reserva en cuanto existe, para cancelarla al final. */
  track: (id: number) => void;
  /** Reserva por la API pública y la anota. */
  book: (slot: Slot, partySize: number) => Promise<void>;
};

/** Martes a sábado dentro del rango, contados desde hoy en París. */
function farDays(): string[] {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Paris",
  }).format(new Date());
  const days: string[] = [];
  for (let offset = FIRST_DAY; offset <= LAST_DAY; offset++) {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    // 0 es domingo y 1 es lunes: el restaurante cierra.
    if (date.getUTCDay() >= 2) days.push(date.toISOString().slice(0, 10));
  }
  return days;
}

async function availability(
  request: APIRequestContext,
  date: string,
): Promise<{ time: string; free: number }[]> {
  const response = await request.get(`/api/availability?date=${date}`);
  expect(response.status()).toBe(200);
  return response.json();
}

/**
 * Cancela lo anotado y, además, lo que haya en los días usados con el correo
 * del test: así cae también una reserva cuya respuesta no llegó a leerse.
 * Intenta todas y falla si alguna queda activa.
 */
async function cancelAll(
  staff: APIRequestContext,
  email: string,
  dates: Set<string>,
  ids: Set<number>,
) {
  const problems: string[] = [];

  for (const date of dates) {
    try {
      const response = await staff.get(`/api/reservations?date=${date}`);
      if (!response.ok()) throw new Error(`estado ${response.status()}`);
      const reservations: { id: number; email: string | null }[] =
        await response.json();
      for (const reservation of reservations) {
        if (reservation.email === email) ids.add(reservation.id);
      }
    } catch (error) {
      problems.push(`No se pudo revisar el día ${date}: ${error}`);
    }
  }

  for (const id of ids) {
    try {
      // Si el test ya la canceló, la API responde 409: cuenta el estado final.
      await staff.patch(`/api/reservations/${id}`, {
        data: { status: "cancelled" },
      });
      const response = await staff.get(`/api/reservations/${id}`);
      if (!response.ok()) throw new Error(`estado ${response.status()}`);
      const { status } = await response.json();
      if (status !== "cancelled") throw new Error(`sigue en "${status}"`);
    } catch (error) {
      problems.push(`La reserva ${id} puede seguir activa: ${error}`);
    }
  }

  if (problems.length > 0) throw new Error(problems.join("\n"));
}

export const test = base.extend<{ booking: Booking }>({
  booking: [
    async ({ playwright, request, baseURL }, use, testInfo) => {
      // La sesión se abre antes de reservar: sin ella no se podría limpiar.
      const staff = await playwright.request.newContext({ baseURL });
      const login = await staff.post("/api/auth", {
        data: { email: "demo@example.com", password: "demo1234" },
      });
      expect(login.status(), "Falta la cuenta de demo").toBe(204);

      const email = `e2e-${testInfo.project.name}-${randomUUID()}@example.com`;
      const dates = new Set<string>();
      const ids = new Set<number>();

      const freeSeats = async (slot: Slot) => {
        const slots = await availability(request, slot.date);
        return slots.find((item) => item.time === slot.time)!.free;
      };

      await use({
        email,
        staff,
        freeSeats,
        track: (id) => ids.add(id),
        findFreeSlot: async (testIndex) => {
          const projectIndex = testInfo.config.projects.findIndex(
            (project) => project.name === testInfo.project.name,
          );
          const group =
            (testInfo.repeatEachIndex *
              testInfo.config.projects.length *
              TESTS_WITH_DAY +
              projectIndex * TESTS_WITH_DAY +
              testIndex) %
            DAY_GROUPS;
          const response = await staff.get("/api/slots");
          expect(response.status()).toBe(200);
          const capacity: { weekday: number; time: string; seats: number }[] =
            await response.json();

          const days = farDays().filter((_, i) => i % DAY_GROUPS === group);
          for (const date of days) {
            const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
            for (const { time, free } of await availability(request, date)) {
              const seats = capacity.find(
                (item) => item.weekday === weekday && item.time === time,
              )?.seats;
              if (seats && free === seats) {
                dates.add(date);
                return { date, time, seats };
              }
            }
          }
          throw new Error(`Ningún horario libre en ${days.join(", ")}`);
        },
        book: async (slot, partySize) => {
          const response = await request.post("/api/reservations", {
            data: {
              date: slot.date,
              time: slot.time,
              partySize,
              name: "Prueba E2E",
              email,
              phone: "01 99 00 00 01",
            },
          });
          expect(response.status()).toBe(201);
          ids.add((await response.json()).id);
        },
      });

      try {
        await cancelAll(staff, email, dates, ids);
      } finally {
        await staff.dispose();
      }
    },
    // Tiempo propio: la limpieza corre aunque el test haya agotado el suyo.
    { timeout: 30_000 },
  ],
});

export { expect };
