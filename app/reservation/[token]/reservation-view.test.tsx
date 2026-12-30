// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { TokenReservation } from "@/lib/token-reservation";
import { ReservationView } from "./reservation-view";

// Un doble de la API.
let stored: TokenReservation | null;
let onCancel: () => Response;
const cancels: string[] = [];

beforeEach(() => {
  stored = {
    reference: "ABC234",
    date: "2027-02-18",
    time: "20:00",
    partySize: 4,
    name: "Ana Prueba",
    state: "active",
  };
  cancels.length = 0;
  onCancel = () => {
    stored = { ...stored!, state: "cancelled" };
    return Response.json(stored);
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init: RequestInit) => {
      if (init.method === "POST") {
        cancels.push(path);
        return onCancel();
      }
      return stored
        ? Response.json(stored)
        : Response.json({ error: { message: "No." } }, { status: 404 });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const press = async (name: string) =>
  fireEvent.click(await screen.findByRole("button", { name }));

test("muestra la reserva y solo cancela después de confirmar", async () => {
  render(<ReservationView token="abc" />);
  expect(await screen.findByText("Jueves 18 de febrero")).toBeVisible();
  await press("Cancelar reserva");
  expect(screen.getByText(/No se puede recuperar/)).toHaveFocus();
  expect(cancels).toEqual([]);
  await press("Sí, cancelar");
  expect(
    await screen.findByRole("heading", { name: "Tu reserva está cancelada." }),
  ).toHaveFocus();
  expect(cancels).toEqual(["/api/reservations/token/abc/cancel"]);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("conservar la reserva no cancela nada", async () => {
  render(<ReservationView token="abc" />);
  await press("Cancelar reserva");
  await press("Conservar la reserva");
  expect(
    await screen.findByRole("button", { name: "Cancelar reserva" }),
  ).toBeVisible();
  expect(cancels).toEqual([]);
});

test.each([
  ["cancelled", "Tu reserva está cancelada."],
  ["past", "Esta reserva ya pasó."],
  ["closed", "Tu reserva"],
] as const)(
  "%s: lo explica, con el teléfono y sin botón",
  async (state, name) => {
    stored = { ...stored!, state };
    render(<ReservationView token="abc" />);
    await screen.findByText("ABC234");
    expect(screen.getByRole("heading", { name })).toBeVisible();
    expect(screen.getByRole("link", { name: "01 99 00 12 34" })).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  },
);

test("explica un enlace que no es válido", async () => {
  stored = null;
  render(<ReservationView token="abc" />);
  expect(
    await screen.findByRole("heading", { name: "Este enlace no es válido." }),
  ).toBeVisible();
});

test("si cambió mientras tanto, avisa y muestra cómo quedó", async () => {
  render(<ReservationView token="abc" />);
  onCancel = () => {
    stored = { ...stored!, state: "closed" };
    return Response.json(
      { error: { message: "Ya no se puede cancelar." } },
      { status: 409 },
    );
  };
  await press("Cancelar reserva");
  await press("Sí, cancelar");
  expect(await screen.findByText("Ya no se puede cancelar.")).toBeVisible();
  expect(await screen.findByText(/¿Tienes dudas\?/)).toBeVisible();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
