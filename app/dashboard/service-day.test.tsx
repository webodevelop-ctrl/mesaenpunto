// @vitest-environment jsdom
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { DayReservation } from "@/lib/day-service";
import { ServiceDay } from "./service-day";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const DAY = "2026-12-30";
const ana: DayReservation = {
  id: 1,
  time: "20:00",
  partySize: 4,
  name: "Ana Demo",
  phone: "01 99 00 00 01",
  source: "online",
  status: "booked",
  emailStatus: null,
};
const slots = [{ id: 1, weekday: 3, time: "20:00", seats: 10 }];

// Un doble de la API, con estado.
let stored: DayReservation[];
let failWith: number | "network" | null;
const writes: { method: string; path: string; body: unknown }[] = [];

beforeEach(() => {
  // Mediodía de DAY en París: el panel vuelve a calcular "hoy" al actualizarse.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${DAY}T11:00:00Z`) });
  stored = [ana];
  failWith = null;
  writes.length = 0;
  router.replace.mockClear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init: RequestInit) => {
      if (failWith === "network") throw new TypeError("network");
      if (failWith) {
        return Response.json(
          { error: { message: "Error de prueba." } },
          { status: failWith },
        );
      }
      if (path === "/api/slots") return Response.json(slots);
      if (init.method === "GET") return Response.json(stored);
      const body = JSON.parse(String(init.body));
      writes.push({ method: init.method!, path, body });
      if (init.method === "PATCH") {
        stored = stored.map((item) => ({ ...item, ...body }));
        return Response.json(stored[0]);
      }
      return Response.json({ ...body, id: 9, reference: "ABC234" });
    }),
  );
});
afterEach(() => vi.useRealTimers());

async function renderDay(day = DAY) {
  render(
    <ServiceDay
      day={day}
      today={DAY}
      initialReservations={[ana]}
      initialSlots={slots}
    />,
  );
  await screen.findByText(/Última vez/);
}

test("Llegó guarda el estado, y repetirlo lo deshace", async () => {
  await renderDay();
  const button = () => screen.getByRole("button", { name: "Llegó: Ana Demo" });
  fireEvent.click(button());
  await waitFor(() => expect(button()).toHaveAttribute("aria-pressed", "true"));
  fireEvent.click(button());
  await waitFor(() =>
    expect(button()).toHaveAttribute("aria-pressed", "false"),
  );
  expect(writes.map(({ body }) => body)).toEqual([
    { status: "arrived" },
    { status: "booked" },
  ]);
});

test("para mañana no se marca la llegada, pero sí se puede cancelar", async () => {
  await renderDay("2026-12-31");
  for (const label of ["Llegó", "No llegó"]) {
    const button = screen.getByRole("button", { name: `${label}: Ana Demo` });
    expect(button).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(button);
  }
  expect(writes).toEqual([]);
  expect(
    screen.getByText(/se activan el día de la reserva/),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Cancelar: Ana Demo" }),
  ).not.toHaveAttribute("aria-disabled", "true");
});

test("Exportar CSV descarga las reservas del día que se ve", async () => {
  await renderDay("2026-12-31");
  const link = screen.getByRole("link", { name: "Exportar CSV" });
  expect(link).toHaveAttribute(
    "href",
    "/api/reservations/export?date=2026-12-31",
  );
  expect(link).toHaveAttribute("download");
});

test("Cancelar pide confirmación", async () => {
  await renderDay();
  fireEvent.click(screen.getByRole("button", { name: "Cancelar: Ana Demo" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(writes).toEqual([]);
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Cancelar reserva" }),
  );
  expect(await screen.findByText("Cancelada")).toBeInTheDocument();
  expect(writes).toEqual([
    {
      method: "PATCH",
      path: "/api/reservations/1",
      body: { status: "cancelled" },
    },
  ]);
});

test("una reserva nueva aparece en menos de 5 segundos", async () => {
  vi.useFakeTimers();
  render(
    <ServiceDay
      day={DAY}
      today={DAY}
      initialReservations={[ana]}
      initialSlots={slots}
    />,
  );
  await act(() => vi.advanceTimersByTimeAsync(0));
  stored = [ana, { ...ana, id: 2, name: "Luis Demo" }];
  await act(() => vi.advanceTimersByTimeAsync(4000));
  expect(screen.getByText("Luis Demo")).toBeInTheDocument();
});

test("avisa si se pierde la conexión", async () => {
  failWith = "network";
  render(
    <ServiceDay
      day={DAY}
      today={DAY}
      initialReservations={[ana]}
      initialSlots={slots}
    />,
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "los datos pueden estar desactualizados",
  );
  expect(screen.getByText("Ana Demo")).toBeInTheDocument();
});

test("si no se guarda, muestra el error y conserva el estado", async () => {
  await renderDay();
  failWith = 409;
  fireEvent.click(screen.getByRole("button", { name: "Llegó: Ana Demo" }));
  expect(await screen.findByText(/No se cambió la reserva/)).toHaveTextContent(
    "Error de prueba.",
  );
  expect(
    screen.getByRole("button", { name: "Llegó: Ana Demo", pressed: false }),
  ).toBeInTheDocument();
});

test("sin sesión, lleva a /login", async () => {
  await renderDay();
  failWith = 401;
  fireEvent.click(screen.getByRole("button", { name: "Llegó: Ana Demo" }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
});

test("la reserva por teléfono respeta los lugares libres", async () => {
  await renderDay();
  fireEvent.click(screen.getByRole("button", { name: "Agregar reserva" }));
  const dialog = await screen.findByRole("dialog");
  const eight = await within(dialog).findByRole("radio", { name: /20:00/ });
  // Quedan 6 de 10.
  fireEvent.change(within(dialog).getByLabelText("Personas"), {
    target: { value: "7" },
  });
  expect(eight).toBeDisabled();
  fireEvent.change(within(dialog).getByLabelText("Personas"), {
    target: { value: "6" },
  });
  expect(eight).toBeEnabled();
  fireEvent.click(eight);
  fireEvent.change(within(dialog).getByLabelText("Nombre"), {
    target: { value: "Eva Demo" },
  });
  fireEvent.change(within(dialog).getByLabelText("Teléfono"), {
    target: { value: "01 99 00 00 02" },
  });

  // Alguien ocupa los lugares mientras se escribe.
  stored = [ana, { ...ana, id: 2 }];
  const submit = () =>
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Agregar reserva" }),
    );
  submit();
  expect(await within(dialog).findByRole("alert")).toHaveTextContent(
    "Ya no quedan lugares suficientes a las 20:00",
  );
  expect(writes).toEqual([]);

  stored = [ana];
  fireEvent.change(within(dialog).getByLabelText("Personas"), {
    target: { value: "2" },
  });
  submit();
  expect(await within(dialog).findByText("Reserva agregada")).toBeVisible();
  expect(writes[0].body).toEqual({
    source: "phone",
    date: DAY,
    time: "20:00",
    partySize: 2,
    name: "Eva Demo",
    phone: "01 99 00 00 02",
  });
});
