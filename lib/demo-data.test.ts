import { describe, expect, test, vi } from "vitest";
import {
  assertLocalDatabase,
  buildDemoReservations,
  DEMO_USER,
  nextOpenDays,
  resetDemoData,
  seedIfEmpty,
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

describe("seedIfEmpty", () => {
  const run = async (empty: boolean) => {
    const query = vi.fn().mockResolvedValue({ rows: [{ empty }] });
    const seeded = await seedIfEmpty({ query }, "2027-01-05");
    return { seeded, statements: query.mock.calls.map(([sql]) => sql) };
  };

  test("carga los datos si la base está vacía, después del bloqueo", async () => {
    const { seeded, statements } = await run(true);
    expect(seeded).toBe(true);
    expect(statements[0]).toContain("pg_advisory_xact_lock");
    expect(statements[2]).toContain("INSERT INTO users");
  });

  test("no escribe ni borra nada si ya hay datos", async () => {
    const { seeded, statements } = await run(false);
    expect(seeded).toBe(false);
    expect(statements).toHaveLength(2);
    expect(statements.join()).not.toMatch(/INSERT|DELETE|UPDATE/);
  });
});

describe("assertLocalDatabase", () => {
  test.each([
    "postgresql://u:p@localhost:5432/mesaenpunto",
    "postgresql://u:p@127.0.0.1/mesaenpunto",
    "postgresql://u:p@[::1]:5432/mesaenpunto",
  ])("acepta una base local: %s", (DATABASE_URL) => {
    expect(() => assertLocalDatabase({ DATABASE_URL })).not.toThrow();
  });

  test.each([
    "postgresql://u:secret@db.example.com:5432/mesaenpunto",
    "postgresql://u:secret@localhost.example.com/mesaenpunto",
    // `pg` se conecta al servidor de `host`, no a `localhost`.
    "postgresql://u:secret@localhost/mesaenpunto?host=db.example.com",
  ])("rechaza otra base, sin NODE_ENV y sin mostrar la clave: %s", (url) => {
    const run = () => assertLocalDatabase({ DATABASE_URL: url });
    expect(run).toThrow(/solo se cargan en una base local/);
    expect(run).not.toThrow(/secret/);
  });

  test("rechaza producción, aunque la base sea local, y una URL ausente", () => {
    expect(() =>
      assertLocalDatabase({
        DATABASE_URL: "postgresql://u:p@localhost/mesaenpunto",
        NODE_ENV: "production",
      }),
    ).toThrow(/producción/);
    expect(() => assertLocalDatabase({})).toThrow(/DATABASE_URL/);
  });
});
