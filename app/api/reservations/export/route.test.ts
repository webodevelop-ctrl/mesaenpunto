import { NextRequest } from "next/server";
import { beforeEach, expect, test, vi } from "vitest";
import { GET } from "./route";

// Doble de prueba: reemplaza a PostgreSQL.
const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

function request(search: string) {
  return new NextRequest(`http://localhost/api/reservations/export${search}`);
}

beforeEach(() => {
  query.mockReset();
});

test.each(["", "?date=", "?date=2027-02-30", "?date=today"])(
  "rechaza una fecha no válida: %j",
  async (search) => {
    const response = await GET(request(search));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("invalid_data");
    expect(query).not.toHaveBeenCalled();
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
