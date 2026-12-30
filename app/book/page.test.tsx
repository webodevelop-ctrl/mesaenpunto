// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DINNER_TIMES, LUNCH_TIMES } from "@/lib/schedule";
import BookPage from "./page";

// Un doble de la API.
let free: Record<string, number>;
let onPost: () => Response;
const posts: unknown[] = [];

beforeEach(() => {
  // Un miércoles, a las 10:00 de París.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-30T09:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  free = { "12:30": 0, "20:00": 4 };
  posts.length = 0;
  onPost = () =>
    Response.json(
      { ...(posts.at(-1) as object), id: 9, reference: "ABC234" },
      { status: 201 },
    );
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_path: string, init: RequestInit) => {
      if (init.method === "POST") {
        posts.push(JSON.parse(String(init.body)));
        return onPost();
      }
      return Response.json(
        [...LUNCH_TIMES, ...DINNER_TIMES].map((time) => ({
          time,
          free: free[time] ?? 10,
        })),
      );
    }),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const open = async (search: Record<string, string> = {}) => {
  render(await BookPage({ searchParams: Promise.resolve(search) }));
  await screen.findByRole("radio", { name: /20:00/ });
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const fillContact = () => {
  type("Nombre", "Ana Prueba");
  type("Correo", "ana@example.com");
  type("Teléfono", "01 99 00 00 01");
};
const confirm = () =>
  fireEvent.click(screen.getByRole("button", { name: "Confirmar reserva" }));

const choice = { date: "2026-12-31", party: "4", time: "20:00" };

test("llega con lo elegido en la portada", async () => {
  await open(choice);
  expect(screen.getByLabelText("Día")).toHaveValue("2026-12-31");
  expect(screen.getByLabelText("Personas")).toHaveValue("4");
  expect(screen.getByRole("radio", { name: /20:00/ })).toBeChecked();
});

test("ignora valores de la dirección que no se pueden reservar", async () => {
  await open({ date: "2027-01-03", party: "9", time: "15:00" });
  expect(screen.getByLabelText("Día")).toHaveValue("2026-12-30");
  expect(screen.getByLabelText("Personas")).toHaveValue("2");
  for (const radio of screen.getAllByRole("radio")) {
    expect(radio).not.toBeChecked();
  }
});

test("deshabilita los horarios sin lugares para el grupo", async () => {
  await open(choice);
  expect(screen.getByRole("radio", { name: /12:30/ })).toBeDisabled();
  type("Personas", "5");
  expect(screen.getByRole("radio", { name: /20:00/ })).toBeDisabled();
  expect(screen.getByRole("status")).toHaveTextContent(
    "A las 20:00 no hay lugar para 5 personas.",
  );
});

test("al confirmar, muestra la foto de la portada y los datos", async () => {
  await open(choice);
  fillContact();
  confirm();
  expect(
    await screen.findByRole("heading", { name: "Tu mesa está reservada." }),
  ).toHaveFocus();
  expect(posts).toEqual([
    {
      date: "2026-12-31",
      time: "20:00",
      partySize: 4,
      name: "Ana Prueba",
      email: "ana@example.com",
      phone: "01 99 00 00 01",
    },
  ]);
  expect(screen.getByRole("img").getAttribute("src")).toContain(
    "table-reserved.jpg",
  );
  for (const text of [
    "Jueves 31 de diciembre",
    "20:00",
    "4 personas",
    "Ana Prueba",
    "ABC234",
    "ana@example.com",
  ]) {
    expect(screen.getByText(text)).toBeInTheDocument();
  }
});

test("si el horario se llena, actualiza los lugares y conserva los datos", async () => {
  await open(choice);
  fillContact();
  onPost = () => {
    free["20:00"] = 1;
    return Response.json(
      { error: { code: "no_seats", message: "No quedan lugares." } },
      { status: 409 },
    );
  };
  confirm();
  expect(await screen.findByText("No quedan lugares.")).toHaveFocus();
  expect(await screen.findByRole("radio", { name: /20:00/ })).toBeDisabled();
  expect(screen.getByLabelText("Nombre")).toHaveValue("Ana Prueba");
  expect(screen.getByLabelText("Correo")).toHaveValue("ana@example.com");
});

test("sin respuesta, avisa que la reserva pudo quedar guardada", async () => {
  await open(choice);
  fillContact();
  onPost = () => {
    throw new TypeError("network");
  };
  confirm();
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "no sabemos si la reserva quedó guardada",
  );
});
