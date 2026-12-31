import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session";
import { GET } from "./route";

// Doble de prueba: reemplaza a PostgreSQL.
const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

function request(search: string, { session = true } = {}) {
  const token = createSessionToken(1, new Date(Date.now() + 60_000));
  return new NextRequest(`http://localhost/api/reservations/export${search}`, {
    headers: session ? { cookie: `${SESSION_COOKIE}=${token}` } : {},
  });
}
const sessionFound = () => query.mockResolvedValueOnce({ rows: [{ id: 1 }] });

beforeEach(() => {
  query.mockReset();
  vi.stubEnv("SESSION_SECRET", "test-only-".repeat(4));
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test("sin sesión, no entrega ningún dato", async () => {
  const response = await GET(request("?date=2027-01-05", { session: false }));
  expect(response.status).toBe(401);
  expect(query).not.toHaveBeenCalled();
});

test.each(["", "?date=", "?date=2027-02-30", "?date=today"])(
  "rechaza una fecha no válida: %j",
  async (search) => {
    sessionFound();
    const response = await GET(request(search));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("invalid_data");
    // Solo la consulta de la sesión.
    expect(query).toHaveBeenCalledTimes(1);
  },
);

test("descarga las reservas del día, sin las canceladas", async () => {
  const row = (name: string, status: string) => ({
    time: "19:30",
    partySize: 2,
    name,
    email: null,
    phone: "0199000001",
    status,
  });
  sessionFound();
  query.mockResolvedValueOnce({
    rows: [
      row("Ana", "booked"),
      row("Luis", "cancelled"),
      row("Eva", "arrived"),
      row("Noa", "no_show"),
    ],
  });
  const response = await GET(request("?date=2027-01-05"));
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
  expect(response.headers.get("Content-Disposition")).toBe(
    'attachment; filename="reservas-2027-01-05.csv"',
  );
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  const names = (await response.text())
    .trim()
    .split("\r\n")
    .slice(1)
    .map((line) => line.split(",")[2]);
  expect(names).toEqual(["Ana", "Eva", "Noa"]);
  expect(query.mock.lastCall?.[1]).toEqual(["2027-01-05"]);
});
