import { NextRequest } from "next/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { verifyPassword } from "@/lib/password";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session";
import * as item from "./[id]/route";
import * as collection from "./route";

// Doble de prueba: reemplaza a PostgreSQL.
const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const createdAt = "2027-01-05T10:00:00.000Z";
const staff = { id: 1, name: "Lina", email: "lina@example.com", createdAt };
const other = { id: 2, name: "Noa", email: "noa@example.com", createdAt };
const newUser = {
  name: " Noa ",
  email: "Noa@Example.com",
  password: "a-long-password",
};
const duplicate = Object.assign(new Error("duplicate"), { code: "23505" });

const tomorrow = () => new Date(Date.now() + 86_400_000);

function request(
  method: string,
  { body, token }: { body?: unknown; token?: string | null } = {},
) {
  const session =
    token === undefined ? createSessionToken(staff.id, tomorrow()) : token;
  return new NextRequest("http://localhost/api/users", {
    method,
    headers: session ? { cookie: `${SESSION_COOKIE}=${session}` } : {},
    body: typeof body === "string" ? body : JSON.stringify(body),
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
  query.mockResolvedValueOnce({ rows: [staff] });
});

describe("sesión", () => {
  test.each([
    ["GET", () => collection.GET(request("GET", { token: null }))],
    ["POST", () => collection.POST(request("POST", { token: null }))],
    ["GET id", () => item.GET(request("GET", { token: null }), context("2"))],
    [
      "PATCH id",
      () => item.PATCH(request("PATCH", { token: null }), context("2")),
    ],
    [
      "DELETE id",
      () => item.DELETE(request("DELETE", { token: null }), context("2")),
    ],
  ])("%s responde 401 sin sesión", async (_name, call) => {
    await expectError(await call(), 401, "unauthorized");
    expect(query).not.toHaveBeenCalled();
  });

  test("rechaza una cookie alterada o vencida", async () => {
    const forged = createSessionToken(2, tomorrow()).replace(/^2/, "1");
    const expired = createSessionToken(1, new Date(Date.now() - 1000));
    for (const token of [forged, expired, "invalid"]) {
      const response = await collection.GET(request("GET", { token }));
      await expectError(response, 401, "unauthorized");
    }
    expect(query).not.toHaveBeenCalled();
  });

  test("rechaza la sesión de una cuenta eliminada", async () => {
    query.mockReset().mockResolvedValueOnce({ rows: [] });
    await expectError(
      await collection.GET(request("GET")),
      401,
      "unauthorized",
    );
  });
});

describe("GET /api/users", () => {
  test.each([[[staff, other]], [[]]])("lista las cuentas", async (rows) => {
    query.mockResolvedValueOnce({ rows });
    const response = await collection.GET(request("GET"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(rows);
    expect(query.mock.lastCall?.[0]).not.toContain("password_hash");
  });
});

describe("POST /api/users", () => {
  test("crea la cuenta y guarda solo el hash", async () => {
    query.mockResolvedValueOnce({ rows: [other] });
    const response = await collection.POST(request("POST", { body: newUser }));
    expect(response.status).toBe(201);
    expect(response.headers.get("Location")).toBe("/api/users/2");
    expect(await response.json()).toEqual(other);

    const [name, email, hash] = query.mock.lastCall?.[1] as string[];
    expect([name, email]).toEqual(["Noa", "noa@example.com"]);
    expect(await verifyPassword(newUser.password, hash)).toBe(true);
  });

  test.each([
    "{",
    [],
    {},
    { ...newUser, name: " " },
    { ...newUser, name: "a\0b" },
    { ...newUser, email: "noa@example" },
    { ...newUser, password: "11-letters-" },
    { ...newUser, password: 123456789012 },
    { ...newUser, id: 9 },
  ])("rechaza datos no válidos: %j", async (body) => {
    const response = await collection.POST(request("POST", { body }));
    await expectError(response, 400, "invalid_data");
    expect(query).toHaveBeenCalledTimes(1);
  });

  test("responde 409 si el correo ya existe", async () => {
    query.mockRejectedValueOnce(duplicate);
    const response = await collection.POST(request("POST", { body: newUser }));
    await expectError(response, 409, "email_taken");
  });
});

describe("/api/users/:id", () => {
  const calls = {
    GET: (id: string) => item.GET(request("GET"), context(id)),
    PATCH: (id: string) =>
      item.PATCH(request("PATCH", { body: { name: "Noa" } }), context(id)),
    DELETE: (id: string) => item.DELETE(request("DELETE"), context(id)),
  };

  test.each(Object.entries(calls))(
    "%s rechaza un id no válido",
    async (_method, call) => {
      for (const id of ["abc", "0", "-1", "1.5", "2147483648"]) {
        query.mockReset().mockResolvedValueOnce({ rows: [staff] });
        await expectError(await call(id), 400, "invalid_data");
        expect(query).toHaveBeenCalledTimes(1);
      }
    },
  );

  test.each(Object.entries(calls))(
    "%s responde 404 si la cuenta no existe",
    async (_method, call) => {
      query.mockResolvedValueOnce({ rows: [] });
      await expectError(await call("99"), 404, "not_found");
    },
  );

  test("GET devuelve la cuenta", async () => {
    query.mockResolvedValueOnce({ rows: [other] });
    const response = await calls.GET("2");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(other);
  });

  test("PATCH cambia solo los campos enviados", async () => {
    query.mockResolvedValueOnce({ rows: [other] });
    const response = await calls.PATCH("2");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(other);
    expect(query.mock.lastCall?.[1]).toEqual([2, "Noa", null]);
  });

  test.each([{}, { email: "invalid" }, { password: "a-long-password" }])(
    "PATCH rechaza datos no válidos: %j",
    async (body) => {
      const response = await item.PATCH(
        request("PATCH", { body }),
        context("2"),
      );
      await expectError(response, 400, "invalid_data");
      expect(query).toHaveBeenCalledTimes(1);
    },
  );

  test("PATCH responde 409 si el correo ya existe", async () => {
    query.mockRejectedValueOnce(duplicate);
    await expectError(await calls.PATCH("2"), 409, "email_taken");
  });

  test("DELETE elimina la cuenta, sin cuerpo", async () => {
    query.mockResolvedValueOnce({ rows: [other] });
    const response = await calls.DELETE("2");
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  test("DELETE no permite eliminar la propia cuenta", async () => {
    await expectError(await calls.DELETE("1"), 409, "own_account");
    expect(query).toHaveBeenCalledTimes(1);
  });
});
