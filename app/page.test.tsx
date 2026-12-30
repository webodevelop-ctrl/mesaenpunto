// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import HomePage from "./page";

// Un miércoles, a las 10:00 de París.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-30T09:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

test("invita a reservar y muestra el nombre del restaurante", () => {
  render(<HomePage />);
  expect(
    screen.getByRole("heading", { level: 1, name: "Reserva tu mesa en línea" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Chez Lina" })).toBeInTheDocument();
});

test("la barra envía personas, día y horario a /book", () => {
  render(<HomePage />);
  const form = screen.getByRole<HTMLFormElement>("form", {
    name: "Reservar una mesa",
  });
  expect(form).toHaveAttribute("action", "/book");
  expect(within(form).getByLabelText("Personas")).toHaveValue("2");
  expect(within(form).getByLabelText("Horario")).toHaveValue("20:00");
  expect([...new FormData(form).keys()].sort()).toEqual([
    "date",
    "party",
    "time",
  ]);
});

test("todos los botones de reserva envían la misma barra", () => {
  render(<HomePage />);
  const form = screen.getByRole("form", { name: "Reservar una mesa" });
  const buttons = screen.getAllByRole<HTMLButtonElement>("button", {
    name: "Reservar una mesa",
  });
  expect(buttons.length).toBeGreaterThanOrEqual(3);
  for (const button of buttons) expect(button.form).toBe(form);
});

test("muestra el menú y el teléfono", () => {
  render(<HomePage />);
  expect(
    screen.getByRole("heading", { name: "Boeuf bourguignon" }),
  ).toBeInTheDocument();
  expect(
    screen.getAllByRole("link", { name: "01 99 00 12 34" })[0],
  ).toHaveAttribute("href", "tel:+33199001234");
});

test("de noche, la barra no propone un horario que ya pasó", () => {
  vi.setSystemTime(new Date("2026-12-30T21:00Z"));
  render(<HomePage />);
  const form = screen.getByRole("form", { name: "Reservar una mesa" });
  expect(within(form).getByLabelText("Día")).toHaveValue("2026-12-31");
  expect(within(form).getByLabelText("Horario")).toHaveValue("20:00");
});

test("el día del cierre y el de la barra son el mismo", () => {
  render(<HomePage />);
  const [bar, closing] = screen.getAllByLabelText<HTMLSelectElement>("Día");
  expect(closing).not.toHaveAttribute("name");
  fireEvent.change(closing, { target: { value: "2027-01-07" } });
  expect(bar).toHaveValue("2027-01-07");
  fireEvent.change(bar, { target: { value: "2027-01-08" } });
  expect(closing).toHaveValue("2027-01-08");
});
