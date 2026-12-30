import { expect, test } from "vitest";
import { freeSeats } from "./booking-rule.ts";
import type { Status } from "./reservation-input.ts";

// Reglas 5 a 8 y tabla de estados de la sección 3 de SPEC.md.
const party = (partySize: number, status: Status = "booked") => ({
  partySize,
  status,
});

test("sin reservas, está libre todo el cupo", () => {
  expect(freeSeats(10, [])).toBe(10);
});

test("resta la suma de personas, no la cantidad de reservas", () => {
  expect(freeSeats(10, [party(4)])).toBe(6);
  expect(freeSeats(10, [party(4), party(3), party(1)])).toBe(2);
});

test.each<Status>(["booked", "arrived", "no_show"])(
  "una reserva %s ocupa lugares",
  (status) => {
    expect(freeSeats(10, [party(4, status)])).toBe(6);
  },
);

test("una reserva cancelada no ocupa lugares", () => {
  expect(freeSeats(10, [party(4, "cancelled")])).toBe(10);
});

test("cancelar una reserva libera sus lugares y solo los suyos", () => {
  const others = [party(3, "arrived"), party(2, "no_show")];
  expect(freeSeats(10, [...others, party(5)])).toBe(0);
  expect(freeSeats(10, [...others, party(5, "cancelled")])).toBe(5);
});

test("con 8 lugares ocupados de 10 quedan 2: caben 2 personas y no 3", () => {
  expect(freeSeats(10, [party(5), party(3)])).toBe(2);
});

test("deja libre el último lugar", () => {
  expect(freeSeats(10, [party(8), party(1)])).toBe(1);
});

test("con el cupo completo no queda ningún lugar", () => {
  expect(freeSeats(10, [party(8), party(2)])).toBe(0);
});

test("un grupo de más de 8, registrado por teléfono, ocupa todos sus lugares", () => {
  expect(freeSeats(20, [party(12)])).toBe(8);
});

test("un cupo de 0 no ofrece lugares", () => {
  expect(freeSeats(0, [])).toBe(0);
  expect(freeSeats(0, [party(4)])).toBe(0);
});

test.each([
  { seats: 9, label: "por una persona" },
  { seats: 4, label: "por varias personas" },
  { seats: 0, label: "hasta cerrar el horario" },
])("si el cupo baja de lo reservado $label, muestra 0", ({ seats }) => {
  expect(freeSeats(seats, [party(6), party(4)])).toBe(0);
});

test("usa el cupo ajustado del horario, no el inicial de 10", () => {
  expect(freeSeats(4, [party(1)])).toBe(3);
  expect(freeSeats(30, [party(8), party(8)])).toBe(14);
});

test("no modifica las reservas que recibe", () => {
  // Bajar el cupo conserva las reservas (sección 5.4).
  const reservations = [party(6), party(4, "cancelled")];
  freeSeats(2, reservations);
  expect(reservations).toEqual([party(6), party(4, "cancelled")]);
});
