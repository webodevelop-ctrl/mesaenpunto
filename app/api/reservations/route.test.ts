import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session";
import { toTokenReservation } from "@/lib/token-reservation";
import * as item from "./[id]/route";
import * as collection from "./route";

// Doble de prueba: reemplaza a PostgreSQL.
const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({
  getPool: () => ({ query }),
  withTransaction: (run: (client: unknown) => unknown) => run({ query }),
}));

// Lo que corre después de responder, aquí corre enseguida.
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (task: () => unknown) => task(),
}));
const mailer = vi.hoisted(() => ({
  sendConfirmation: vi.fn(),
  sendCancellation: vi.fn(),
}));
vi.mock("@/lib/mailer", () => mailer);

const newReservation = {
  date: "2027-01-05",
  time: "19:30",
  partySize: 4,
  name: "Noa",
  email: "noa@example.com",
  phone: "01 99 00 00 01",
};
const reservation = {
  ...newReservation,
  id: 7,
  reference: "ABC234",
  source: "online",
  status: "booked",
};

function request(
  method: string,
  {
    body,
    session = true,
    search = "",
    ip = "203.0.113.1",
  }: {
    body?: unknown;
    session?: boolean;
    search?: string;
    ip?: string;
  } = {},
) {
  const token = createSessionToken(1, new Date(Date.now() + 60_000));
  return new NextRequest(`http://localhost/api/reservations${search}`, {
    method,
    headers: {
      "x-forwarded-for": ip,
      ...(session && { cookie: `${SESSION_COOKIE}=${token}` }),
    },
    body: JSON.stringify(body),
  });
}

const context = (id: string) => ({ params: Promise.resolve({ id }) });
const sessionFound = () => query.mockResolvedValueOnce({ rows: [{ id: 1 }] });
// Las dos consultas previas al `INSERT`: el cupo y las reservas del horario.
const slotIsFree = () =>
  query
    .mockResolvedValueOnce({ rows: [{ seats: 10 }] })
    .mockResolvedValueOnce({ rows: [] });

// En línea, antes van el bloqueo del correo y la cuenta de sus reservas.
const emailHas = (count: number) =>
  query
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{ count }] });

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({
    error: { code, message: expect.any(String) },
  });
}

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "test-secret-test-secret-test-secret");
  // Martes, 20:15 en París.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-05T19:15:00Z") });
  query.mockReset();
  mailer.sendConfirmation.mockReset();
  mailer.sendCancellation.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

test("las rutas del personal responden 401 sin sesión", async () => {
  const none = { session: false };
  const byPhone = { ...newReservation, source: "phone" };
  const responses = [
    await collection.GET(
      request("GET", { ...none, search: "?date=2027-01-05" }),
    ),
    await collection.POST(request("POST", { ...none, body: byPhone })),
    await item.GET(request("GET", none), context("7")),
    await item.PATCH(
      request("PATCH", { ...none, body: { status: "arrived" } }),
      context("7"),
    ),
    await item.DELETE(request("DELETE", none), context("7")),
  ];
  for (const response of responses) {
    await expectError(response, 401, "unauthorized");
  }
  expect(query).not.toHaveBeenCalled();
});

describe("GET /api/reservations", () => {
  test.each([[[reservation]], [[]]])("lista las de un día", async (rows) => {
    sessionFound();
    query.mockResolvedValueOnce({ rows });
    const response = await collection.GET(
      request("GET", { search: "?date=2027-01-05" }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(rows);
    expect(query.mock.lastCall?.[1]).toEqual(["2027-01-05"]);
  });

  test.each(["", "?date=", "?date=2027-02-30", "?date=today"])(
    "rechaza una fecha no válida: %j",
    async (search) => {
      sessionFound();
      const response = await collection.GET(request("GET", { search }));
      await expectError(response, 400, "invalid_data");
      expect(query).toHaveBeenCalledTimes(1);
    },
  );
});

describe("POST /api/reservations", () => {
  test("un cliente reserva sin sesión, incluso una hora de hoy que ya pasó", async () => {
    emailHas(0);
    slotIsFree();
    query.mockResolvedValueOnce({ rows: [reservation] });
    const response = await collection.POST(
      request("POST", { body: newReservation, session: false }),
    );
    expect(response.status).toBe(201);
    expect(response.headers.get("Location")).toBe("/api/reservations/7");
    expect(await response.json()).toEqual(reservation);

    const [reference, ...rest] = query.mock.lastCall?.[1] as unknown[];
    const values = rest.slice(0, -1);
    // El token va solo en el correo; en la base, su hash.
    const [sent, token] = mailer.sendConfirmation.mock.lastCall!;
    expect(sent).toEqual(reservation);
    expect(token).toMatch(/^[\w-]{43}$/);
    expect(rest.at(-1)).toBe(createHash("sha256").update(token).digest("hex"));
    expect(reference).toMatch(/^[2-9A-HJ-NP-Z]{6}$/);
    expect(values).toEqual([
      "2027-01-05",
      "19:30",
      4,
      "Noa",
      "noa@example.com",
      "01 99 00 00 01",
      "online",
    ]);
  });

  test("el personal registra una reserva por teléfono sin correo", async () => {
    sessionFound();
    slotIsFree();
    query.mockResolvedValueOnce({ rows: [reservation] });
    const response = await collection.POST(
      request("POST", {
        body: {
          ...newReservation,
          source: "phone",
          email: undefined,
          partySize: 9,
        },
      }),
    );
    expect(response.status).toBe(201);
    const values = query.mock.lastCall?.[1] as unknown[];
    expect(values[5]).toBeNull();
    expect(values[7]).toBe("phone");
    expect(values[8]).toBeNull();
    expect(mailer.sendConfirmation).not.toHaveBeenCalled();
  });

  test("usa otra referencia si la primera ya existe", async () => {
    emailHas(0);
    slotIsFree();
    query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [reservation] });
    const response = await collection.POST(
      request("POST", { body: newReservation, session: false }),
    );
    expect(response.status).toBe(201);
    // El correo (2), el cupo, las reservas del horario y dos `INSERT`.
    expect(query).toHaveBeenCalledTimes(6);
  });

  test("acepta la tercera reserva próxima de un correo y rechaza la cuarta", async () => {
    const post = () =>
      collection.POST(
        request("POST", {
          body: { ...newReservation, email: "Noa@Example.com" },
          session: false,
          ip: "203.0.113.2",
        }),
      );
    emailHas(2);
    slotIsFree();
    query.mockResolvedValueOnce({ rows: [reservation] });
    expect((await post()).status).toBe(201);

    query.mockClear();
    emailHas(3);
    await expectError(await post(), 429, "too_many_reservations");
    // Se bloquea el correo, se cuenta desde hoy y no se guarda nada.
    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[0][0]).toContain("pg_advisory_xact_lock");
    expect(query.mock.calls[1][0]).toMatch(/status = 'booked' AND date >= \$2/);
    expect(query.mock.calls[1][1]).toEqual(["noa@example.com", "2027-01-05"]);
    expect(mailer.sendConfirmation).toHaveBeenCalledTimes(1);
  });

  describe("con 10 reservas en una hora desde la misma dirección IP", () => {
    const post = (ip: string) =>
      collection.POST(
        request("POST", { body: newReservation, session: false, ip }),
      );
    const accepted = () => {
      emailHas(0);
      slotIsFree();
      query.mockResolvedValueOnce({ rows: [reservation] });
    };

    test("rechaza la siguiente, no afecta a otra IP y se libera a la hora", async () => {
      for (let count = 0; count < 10; count++) {
        accepted();
        expect((await post("203.0.113.3")).status).toBe(201);
      }
      query.mockClear();
      const blocked = await post("203.0.113.3");
      expect(blocked.headers.get("Retry-After")).toBe("3600");
      await expectError(blocked, 429, "too_many_requests");
      expect(query).not.toHaveBeenCalled();

      accepted();
      expect((await post("203.0.113.4")).status).toBe(201);
      vi.advanceTimersByTime(60 * 60_000);
      accepted();
      expect((await post("203.0.113.3")).status).toBe(201);
    });

    test("no cuenta las rechazadas ni las que fallan", async () => {
      for (let count = 0; count < 10; count++) {
        emailHas(0);
        query
          .mockResolvedValueOnce({ rows: [{ seats: 3 }] })
          .mockResolvedValueOnce({ rows: [] });
        await expectError(await post("203.0.113.5"), 409, "no_seats");
      }
      query.mockRejectedValueOnce(new Error("sin base"));
      await expect(post("203.0.113.5")).rejects.toThrow("sin base");
      accepted();
      expect((await post("203.0.113.5")).status).toBe(201);
    });

    test("no limita las reservas por teléfono del personal", async () => {
      for (let count = 0; count < 11; count++) {
        sessionFound();
        slotIsFree();
        query.mockResolvedValueOnce({ rows: [reservation] });
        const response = await collection.POST(
          request("POST", {
            body: { ...newReservation, source: "phone" },
            ip: "203.0.113.6",
          }),
        );
        expect(response.status).toBe(201);
      }
    });
  });

  test.each([
    undefined,
    null,
    {},
    { ...newReservation, partySize: 9 },
    { ...newReservation, date: "2027-01-04" },
    { ...newReservation, status: "arrived" },
  ])("rechaza datos no válidos: %j", async (body) => {
    const response = await collection.POST(
      request("POST", { body, session: false }),
    );
    await expectError(response, 400, "invalid_data");
    expect(query).not.toHaveBeenCalled();
  });
});

describe("/api/reservations/:id", () => {
  const patch = (body: unknown, id = "7") =>
    item.PATCH(request("PATCH", { body }), context(id));
  const calls = {
    GET: (id: string) => item.GET(request("GET"), context(id)),
    PATCH: (id: string) => patch({ status: "arrived" }, id),
    DELETE: (id: string) => item.DELETE(request("DELETE"), context(id)),
  };

  beforeEach(() => {
    sessionFound();
  });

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
      query.mockResolvedValue({ rows: [] });
      await expectError(await call("99"), 404, "not_found");
    },
  );

  test("GET devuelve la reserva", async () => {
    query.mockResolvedValueOnce({ rows: [reservation] });
    const response = await calls.GET("7");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(reservation);
  });

  test.each([
    ["booked", ["booked", "arrived", "no_show"], null],
    ["arrived", ["booked", "arrived", "no_show"], "2027-01-05"],
    ["no_show", ["booked", "arrived", "no_show"], "2027-01-05"],
    ["cancelled", ["booked"], null],
  ])(
    "PATCH pasa a %s solo desde %j, con fecha límite %j",
    async (status, from, lastDay) => {
      query.mockResolvedValueOnce({ rows: [{ ...reservation, status }] });
      const response = await patch({ status });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ...reservation, status });
      expect(query.mock.lastCall?.[1]).toEqual([7, status, from, lastDay]);
      expect(mailer.sendCancellation).toHaveBeenCalledTimes(
        status === "cancelled" ? 1 : 0,
      );
    },
  );

  test("PATCH responde 409 si el cambio no está permitido", async () => {
    query.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({
      rows: [{ ...reservation, status: "cancelled" }],
    });
    await expectError(
      await patch({ status: "booked" }),
      409,
      "status_not_allowed",
    );
  });

  test("PATCH no acepta arrived en una reserva para mañana, y el cliente todavía puede cancelar", async () => {
    // Hoy es 2027-01-05. El doble guarda la reserva y aplica las condiciones
    // del `UPDATE`: el estado y, si la hay, una fecha límite.
    const stored = { ...reservation, date: "2027-01-06" };
    query.mockImplementation(async (sql: string, values: unknown[]) => {
      if (sql.startsWith("UPDATE")) {
        const [, status, from] = values as [number, string, string[]];
        const limit = /\bdate <= \$(\d+)/.exec(sql);
        const allowed =
          from.includes(stored.status) &&
          (!limit || stored.date <= String(values[Number(limit[1]) - 1]));
        if (!allowed) return { rows: [] };
        stored.status = status;
      }
      return { rows: [{ ...stored }] };
    });

    const response = await patch({ status: "arrived" });

    // `soft`: muestra las dos consecuencias del bug, no solo la primera.
    expect.soft(response.status).toBe(409);
    const { rows } = await query("SELECT");
    // `active` es lo que muestra el botón para cancelar en su página.
    expect.soft(toTokenReservation(rows[0], "2027-01-05").state).toBe("active");
  });

  test.each([{}, { status: "done" }, { status: "arrived", partySize: 2 }])(
    "PATCH rechaza datos no válidos: %j",
    async (body) => {
      await expectError(await patch(body), 400, "invalid_data");
      expect(query).toHaveBeenCalledTimes(1);
    },
  );

  test("DELETE borra la reserva, sin cuerpo", async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 7 }] });
    const response = await calls.DELETE("7");
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });
});
