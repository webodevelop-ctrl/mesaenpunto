import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET } from "./route";

// Doble de prueba: reemplaza a PostgreSQL.
const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const unavailable = {
  error: { code: "unavailable", message: "El servicio no está disponible." },
};

beforeEach(() => {
  query.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("responde 200 sin sesión si la base responde", async () => {
  query.mockResolvedValueOnce({ rows: [] });
  const response = await GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ status: "ok" });
  expect(query).toHaveBeenCalledOnce();
});

test("responde 503 si la base falla, sin mostrar el error", async () => {
  query.mockRejectedValueOnce(new Error("connect ECONNREFUSED 10.0.0.1:5432"));
  const response = await GET();
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual(unavailable);
});

test("responde 503 a los 3 segundos si la base no contesta", async () => {
  vi.useFakeTimers();
  query.mockReturnValueOnce(new Promise(() => {}));
  const pending = GET();
  await vi.advanceTimersByTimeAsync(3_000);
  const response = await pending;
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual(unavailable);
});
