import { createHash } from "node:crypto";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { POST } from "./cancel/route";
import { GET } from "./route";

// Doble de prueba: reemplaza a PostgreSQL.
const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const TOKEN = "a".repeat(43);
const HASH = createHash("sha256").update(TOKEN).digest("hex");
const visible = {
  reference: "ABC234",
  date: "2027-01-05",
  time: "19:30",
  partySize: 4,
  name: "Noa",
};
const row = {
  ...visible,
  id: 7,
  email: "noa@example.com",
  phone: "01 99 00 00 01",
  source: "online",
  status: "booked",
};
const call = (handler: typeof GET, token = TOKEN) =>
  handler(new Request("http://localhost"), {
    params: Promise.resolve({ token }),
  });

beforeEach(() => {
  // Martes, 20:15 en París: la hora de la reserva ya pasó, el día no.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-05T19:15:00Z") });
  query.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

test.each([
  ["booked", "2027-01-05", "active"],
  ["booked", "2027-01-02", "past"],
  ["arrived", "2027-01-05", "closed"],
  ["cancelled", "2027-01-02", "cancelled"],
])("GET: %s el %s se muestra como %s", async (status, date, state) => {
  query.mockResolvedValueOnce({ rows: [{ ...row, status, date }] });
  const response = await call(GET);
  expect(response.status).toBe(200);
  // Ni id, ni correo, ni teléfono.
  expect(await response.json()).toEqual({ ...visible, date, state });
  // Leer no cancela: una sola consulta, de lectura, por el hash.
  expect(query).toHaveBeenCalledTimes(1);
  expect(query.mock.lastCall![0]).toMatch(/^SELECT/);
  expect(query.mock.lastCall![1]).toEqual([HASH]);
});

test("POST cancela", async () => {
  query.mockResolvedValueOnce({ rows: [{ ...row, status: "cancelled" }] });
  const response = await call(POST);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ...visible, state: "cancelled" });
  expect(query.mock.lastCall![1]).toEqual([HASH, "2027-01-05"]);
});

test("POST responde 409 si ya no se puede cancelar", async () => {
  query
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{ ...row, status: "arrived" }] });
  expect((await call(POST)).status).toBe(409);
});

test.each([GET, POST])(
  "404 con un token desconocido o mal formado",
  async (h) => {
    query.mockResolvedValue({ rows: [] });
    expect((await call(h)).status).toBe(404);
    query.mockClear();
    expect((await call(h, "abc")).status).toBe(404);
    expect(query).not.toHaveBeenCalled();
  },
);
