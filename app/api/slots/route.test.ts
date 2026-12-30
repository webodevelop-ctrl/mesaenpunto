import { NextRequest } from "next/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session";
import * as item from "./[id]/route";
import * as collection from "./route";

// Doble de prueba: reemplaza a PostgreSQL.
const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({
  getPool: () => ({ query }),
  withTransaction: (run: (client: unknown) => unknown) => run({ query }),
}));

const slot = { id: 1, weekday: 2, time: "12:00", seats: 10 };
const newSlot = { weekday: 2, time: "12:00", seats: 10 };

function request(method: string, body?: unknown, session = true) {
  const token = createSessionToken(1, new Date(Date.now() + 60_000));
  return new NextRequest("http://localhost/api/slots", {
    method,
    headers: session ? { cookie: `${SESSION_COOKIE}=${token}` } : {},
    body: JSON.stringify(body),
  });
}

const context = (id: string) => ({ params: Promise.resolve({ id }) });

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({
    error: { code, message: expect.any(String) },
  });
}

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "test-secret-test-secret-test-secret");
  query.mockReset();
  // La primera consulta de cada ruta comprueba la cuenta de la sesión.
  query.mockResolvedValueOnce({ rows: [{ id: 1 }] });
});

test("todas las rutas responden 401 sin sesión", async () => {
  const responses = [
    await collection.GET(request("GET", undefined, false)),
    await collection.POST(request("POST", newSlot, false)),
    await collection.PUT(request("PUT", [{ id: 1, seats: 4 }], false)),
    await item.GET(request("GET", undefined, false), context("1")),
    await item.PATCH(request("PATCH", { seats: 4 }, false), context("1")),
    await item.DELETE(request("DELETE", undefined, false), context("1")),
  ];
  for (const response of responses) {
    await expectError(response, 401, "unauthorized");
  }
  expect(query).not.toHaveBeenCalled();
});

test.each([[[slot]], [[]]])("GET lista los cupos", async (rows) => {
  query.mockResolvedValueOnce({ rows });
  const response = await collection.GET(request("GET"));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(rows);
});

describe("POST /api/slots", () => {
  test("crea el horario", async () => {
    query.mockResolvedValueOnce({ rows: [slot] });
    const response = await collection.POST(request("POST", newSlot));
    expect(response.status).toBe(201);
    expect(response.headers.get("Location")).toBe("/api/slots/1");
    expect(await response.json()).toEqual(slot);
    expect(query.mock.lastCall?.[1]).toEqual([2, "12:00", 10]);
  });

  test("responde 409 si ya existe", async () => {
    query.mockResolvedValueOnce({ rows: [] });
    const response = await collection.POST(request("POST", newSlot));
    await expectError(response, 409, "slot_exists");
  });

  test.each([
    undefined,
    {},
    { ...newSlot, weekday: 1 },
    { ...newSlot, weekday: 7 },
    { ...newSlot, weekday: "2" },
    { ...newSlot, time: "14:00" },
    { ...newSlot, seats: -1 },
    { ...newSlot, id: 9 },
  ])("rechaza datos no válidos: %j", async (body) => {
    const response = await collection.POST(request("POST", body));
    await expectError(response, 400, "invalid_data");
    expect(query).toHaveBeenCalledTimes(1);
  });
});

describe("PUT /api/slots", () => {
  const changes = [
    { id: 2, seats: 0 },
    { id: 1, seats: 4 },
  ];

  test("cambia todos los cupos", async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 1 }, { id: 2 }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [slot] });
    const response = await collection.PUT(request("PUT", changes));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([slot]);
    expect(query.mock.calls[2][1]).toEqual([
      [2, 1],
      [0, 4],
    ]);
  });

  test("no cambia ninguno si falta un horario", async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 1 }] });
    const response = await collection.PUT(request("PUT", changes));
    await expectError(response, 404, "not_found");
    expect(query).toHaveBeenCalledTimes(2);
  });

  test.each([
    undefined,
    {},
    [],
    [null],
    [{ id: 0, seats: 1 }],
    [{ id: 1, seats: 1.5 }],
    [{ id: 1, seats: 2_147_483_648 }],
    [{ id: 1, seats: 1, time: "12:00" }],
    [changes[0], changes[0]],
  ])("rechaza datos no válidos: %j", async (body) => {
    const response = await collection.PUT(request("PUT", body));
    await expectError(response, 400, "invalid_data");
    expect(query).toHaveBeenCalledTimes(1);
  });
});

describe("/api/slots/:id", () => {
  const calls = {
    GET: (id: string) => item.GET(request("GET"), context(id)),
    PATCH: (id: string) =>
      item.PATCH(request("PATCH", { seats: 0 }), context(id)),
    DELETE: (id: string) => item.DELETE(request("DELETE"), context(id)),
  };

  test.each(Object.entries(calls))(
    "%s rechaza un id no válido",
    async (_method, call) => {
      await expectError(await call("abc"), 400, "invalid_data");
      expect(query).toHaveBeenCalledTimes(1);
    },
  );

  test.each(Object.entries(calls))(
    "%s responde 404 si no existe",
    async (_method, call) => {
      query.mockResolvedValueOnce({ rows: [] });
      await expectError(await call("99"), 404, "not_found");
    },
  );

  test("GET devuelve el horario", async () => {
    query.mockResolvedValueOnce({ rows: [slot] });
    const response = await calls.GET("1");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(slot);
  });

  test("PATCH acepta un cupo de 0", async () => {
    query.mockResolvedValueOnce({ rows: [{ ...slot, seats: 0 }] });
    const response = await calls.PATCH("1");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ...slot, seats: 0 });
    expect(query.mock.lastCall?.[1]).toEqual([1, 0]);
  });

  test.each([{}, { seats: "4" }, { seats: 4, time: "12:00" }])(
    "PATCH rechaza datos no válidos: %j",
    async (body) => {
      const response = await item.PATCH(request("PATCH", body), context("1"));
      await expectError(response, 400, "invalid_data");
      expect(query).toHaveBeenCalledTimes(1);
    },
  );

  test("DELETE elimina el horario, sin cuerpo", async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 1 }] });
    const response = await calls.DELETE("1");
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });
});
