import { NextRequest, type NextResponse } from "next/server";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { hashPassword } from "@/lib/password";
import {
  createSessionToken,
  getSessionUser,
  SESSION_COOKIE,
} from "@/lib/session";
import { DELETE, POST } from "./route";

// Doble de prueba: reemplaza a PostgreSQL.
const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const password = "a-long-password";
let passwordHash: string;

beforeAll(async () => {
  passwordHash = await hashPassword(password);
});

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "test-secret-test-secret-test-secret");
  query.mockReset();
});

function request(
  method: string,
  body?: unknown,
  token?: string,
  ip = "203.0.113.1",
) {
  return new NextRequest("http://localhost/api/auth", {
    method,
    headers: {
      "x-forwarded-for": ip,
      ...(token && { cookie: `${SESSION_COOKIE}=${token}` }),
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/auth", () => {
  test("abre una sesión de 12 horas con una cookie protegida", async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 1, passwordHash }] });
    const response = await POST(
      request("POST", { email: " Lina@Example.com ", password }),
    );
    expect(response.status).toBe(204);
    expect(query.mock.lastCall?.[1]).toEqual(["lina@example.com"]);

    const header = response.headers.get("set-cookie");
    expect(header).toMatch(/HttpOnly/i);
    expect(header).toMatch(/SameSite=lax/i);
    expect(header).toMatch(/Path=\//i);

    const cookie = (response as NextResponse).cookies.get(SESSION_COOKIE);
    const hours = (Number(cookie?.expires) - Date.now()) / 3_600_000;
    expect(hours).toBeCloseTo(12, 1);

    // La cookie emitida abre las rutas protegidas.
    query.mockResolvedValueOnce({ rows: [{ id: 1 }] });
    expect(
      await getSessionUser(request("GET", undefined, cookie?.value)),
    ).toEqual({ id: 1 });
  });

  test("responde igual con un correo desconocido o una contraseña incorrecta", async () => {
    query.mockResolvedValueOnce({ rows: [] });
    const unknown = await POST(
      request("POST", { email: "x@example.com", password }),
    );
    query.mockResolvedValueOnce({ rows: [{ id: 1, passwordHash }] });
    const wrong = await POST(
      request("POST", { email: "lina@example.com", password: "wrong" }),
    );
    for (const response of [unknown, wrong]) {
      expect(response.status).toBe(401);
      expect(response.headers.get("set-cookie")).toBeNull();
    }
    const body = await unknown.json();
    expect(body.error.code).toBe("invalid_credentials");
    expect(await wrong.json()).toEqual(body);
  });

  test.each([
    undefined,
    null,
    {},
    { email: "lina@example.com" },
    { email: "lina@example.com", password: 123 },
    { email: "a\0@example.com", password },
    { email: "lina@example.com", password: "a".repeat(129) },
  ])("rechaza datos no válidos: %j", async (body) => {
    const response = await POST(request("POST", body));
    expect(response.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });
});

describe("con 10 intentos fallidos desde la misma dirección IP", () => {
  const login = (ip: string, value = password) =>
    POST(
      request(
        "POST",
        { email: "lina@example.com", password: value },
        undefined,
        ip,
      ),
    );

  test("bloquea también la contraseña correcta, solo desde esa IP", async () => {
    query.mockResolvedValue({ rows: [{ id: 1, passwordHash }] });
    // Los inicios de sesión correctos no cuentan.
    expect((await login("203.0.113.2")).status).toBe(204);
    const failed = await Promise.all(
      Array.from({ length: 10 }, () => login("203.0.113.2", "wrong")),
    );
    expect(failed.map(({ status }) => status)).toEqual(Array(10).fill(401));

    query.mockClear();
    const blocked = await login("203.0.113.2");
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await blocked.json()).error.code).toBe("too_many_requests");
    expect(query).not.toHaveBeenCalled();

    expect((await login("203.0.113.3")).status).toBe(204);
  });
});

describe("DELETE /api/auth", () => {
  test("borra la cookie", async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 1 }] });
    const token = createSessionToken(1, new Date(Date.now() + 60_000));
    const response = await DELETE(request("DELETE", undefined, token));
    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toMatch(/^session=;.*Max-Age=0/);
  });

  test("responde 401 sin sesión", async () => {
    expect((await DELETE(request("DELETE"))).status).toBe(401);
  });
});
