import { types } from "pg";
import { beforeEach, expect, test, vi } from "vitest";
import { getPool, withTransaction } from "./db";

const { PoolDouble, client } = vi.hoisted(() => ({
  client: { query: vi.fn(), release: vi.fn() },
  PoolDouble: vi.fn(
    class {
      on = vi.fn();
      connect = async () => client;
    },
  ),
}));

// Doble de prueba: ningún test se conecta a PostgreSQL.
vi.mock("pg", async (importOriginal) => ({
  ...(await importOriginal<typeof import("pg")>()),
  Pool: PoolDouble,
}));

beforeEach(() => {
  delete (globalThis as { dbPool?: unknown }).dbPool;
  PoolDouble.mockClear();
  client.query.mockReset().mockResolvedValue({ rows: [] });
  client.release.mockClear();
  vi.unstubAllEnvs();
});

test("crea un solo pool con DATABASE_URL", () => {
  vi.stubEnv("DATABASE_URL", "postgresql://test");
  expect(getPool()).toBe(getPool());
  expect(PoolDouble).toHaveBeenCalledExactlyOnceWith({
    connectionString: "postgresql://test",
  });
});

test("avisa si falta DATABASE_URL", () => {
  vi.stubEnv("DATABASE_URL", "");
  expect(() => getPool()).toThrow("DATABASE_URL");
});

test("lee las columnas date como texto", () => {
  const parse = types.getTypeParser(types.builtins.DATE);
  expect(parse("2027-03-28")).toBe("2027-03-28");
});

test("confirma la transacción y libera la conexión", async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://test");
  expect(await withTransaction(async () => "result")).toBe("result");
  expect(client.query.mock.calls).toEqual([["BEGIN"], ["COMMIT"]]);
  expect(client.release).toHaveBeenCalledExactlyOnceWith(undefined);
});

test("revierte la transacción si hay un error", async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://test");
  await expect(
    withTransaction(() => Promise.reject(new Error("failure"))),
  ).rejects.toThrow("failure");
  expect(client.query.mock.calls).toEqual([["BEGIN"], ["ROLLBACK"]]);
  expect(client.release).toHaveBeenCalledOnce();
});
