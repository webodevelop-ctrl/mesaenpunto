import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET } from "./route";

// Doble de prueba: reemplaza a PostgreSQL.
const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const get = (search: string) =>
  GET(new NextRequest(`http://localhost/api/availability${search}`));

beforeEach(() => {
  // Martes, 20:15 en París.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-05T19:15:00Z") });
  query.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

test("da los lugares libres de cada horario, sin datos de las reservas", async () => {
  query
    .mockResolvedValueOnce({
      rows: [
        { time: "19:30", seats: 10 },
        { time: "20:00", seats: 2 },
      ],
    })
    .mockResolvedValueOnce({
      rows: [
        { time: "19:30", partySize: 4, status: "booked" },
        { time: "19:30", partySize: 3, status: "cancelled" },
        { time: "20:00", partySize: 4, status: "no_show" },
      ],
    });
  const response = await get("?date=2027-01-05");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([
    { time: "12:00", free: 0 },
    { time: "12:30", free: 0 },
    { time: "13:00", free: 0 },
    { time: "13:30", free: 0 },
    { time: "19:30", free: 6 },
    { time: "20:00", free: 0 },
    { time: "20:30", free: 0 },
    { time: "21:00", free: 0 },
  ]);
});

test.each([
  "",
  "?date=2027-02-30",
  "?date=2027-01-04", // lunes
  "?date=2027-01-02", // ya pasó
  "?date=2027-03-09", // más de 60 días
])("rechaza un día que no se puede reservar: %j", async (search) => {
  const response = await get(search);
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    error: { code: "invalid_data", message: expect.any(String) },
  });
  expect(query).not.toHaveBeenCalled();
});
