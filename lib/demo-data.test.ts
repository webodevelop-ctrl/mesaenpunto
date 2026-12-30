import { describe, expect, test, vi } from "vitest";
import {
  buildDemoReservations,
  DEMO_USER,
  nextOpenDays,
  resetDemoData,
} from "./demo-data";
import { verifyPassword } from "./password";
import { parseNewReservation } from "./reservation-input";

test.each([
  // Miércoles: hoy y mañana.
  ["2026-12-30", ["2026-12-30", "2026-12-31"]],
  // Sábado: salta el domingo y el lunes.
  ["2027-01-02", ["2027-01-02", "2027-01-05"]],
  ["2027-01-03", ["2027-01-05", "2027-01-06"]],
  ["2027-01-04", ["2027-01-05", "2027-01-06"]],
])("desde %s, los días abiertos son %j", (today, days) => {
  expect(nextOpenDays(today, 2)).toEqual(days);
});

// Una semana completa, para cubrir cada día en que se puede ejecutar.
describe.each([
  "2027-01-04",
  "2027-01-05",
  "2027-01-06",
  "2027-01-07",
  "2027-01-08",
  "2027-01-09",
  "2027-01-10",
])("reservas de demo del %s", (today) => {
  const reservations = buildDemoReservations(today);
  const [first] = nextOpenDays(today, 2);

  const seats = new Map<string, number>();
  for (const { date, time, partySize, status } of reservations) {
    if (status === "cancelled") continue;
    const key = `${date} ${time}`;
    seats.set(key, (seats.get(key) ?? 0) + partySize);
  }

  test("el primer día llena las 12:30 y ocupa 6 lugares a las 20:00", () => {
    expect(seats.get(`${first} 12:30`)).toBe(10);
    expect(seats.get(`${first} 20:00`)).toBe(6);
  });

  test("respetan las reglas y el cupo", () => {
    expect(reservations).toHaveLength(10);
    expect(Math.max(...seats.values())).toBeLessThanOrEqual(10);
    for (const { status, ...input } of reservations) {
      expect(status).toBeTruthy();
      expect(parseNewReservation(input, today)).toEqual({
        ok: true,
        data: input,
      });
    }
  });

  test("tienen los dos orígenes y todos los estados", () => {
    const statuses = new Set(reservations.map(({ status }) => status));
    const sources = new Set(reservations.map(({ source }) => source));
    expect(statuses.size).toBe(4);
    expect(sources.size).toBe(2);
  });
});

test("restablece la cuenta, los cupos y las reservas, en ese orden", async () => {
  // Doble de prueba: reemplaza a PostgreSQL.
  const query = vi.fn().mockResolvedValue({ rows: [] });
  await resetDemoData({ query }, "2027-01-05");

  const [user, slots, cleanup, ...inserts] = query.mock.calls;
  expect(user[0]).toContain("INSERT INTO users");
  expect(await verifyPassword(DEMO_USER.password, user[1][2])).toBe(true);
  expect(slots[0]).toContain("INSERT INTO slots");
  expect(slots[1][0]).toHaveLength(5);
  expect(slots[1][1]).toHaveLength(8);
  expect(slots[1][2]).toBe(10);
  expect(cleanup).toEqual(["DELETE FROM reservations"]);
  expect(inserts).toHaveLength(10);
  for (const [sql] of inserts) expect(sql).toContain("INTO reservations");
});
