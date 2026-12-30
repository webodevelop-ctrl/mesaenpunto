import { expect, test } from "vitest";
import {
  adjacentServiceDay,
  allowedActions,
  buildMeals,
  type DayReservation,
  disabledActions,
  longDayLabel,
  statusAfter,
} from "./day-service.ts";

// 2026-12-30 es miércoles.
const DAY = "2026-12-30";
const slots = [
  { id: 1, weekday: 3, time: "12:30", seats: 10 },
  { id: 2, weekday: 3, time: "20:00", seats: 4 },
  { id: 3, weekday: 4, time: "12:00", seats: 10 },
];
const base: DayReservation = {
  id: 1,
  time: "12:30",
  partySize: 4,
  name: "Ana Demo",
  phone: "01 99 00 00 01",
  source: "online",
  status: "booked",
  emailStatus: null,
};

test("ocupan lugares todas las reservas, salvo las canceladas", () => {
  const [lunch, dinner] = buildMeals(
    DAY,
    [
      { ...base, id: 1, status: "cancelled" },
      { ...base, id: 2, status: "no_show" },
      { ...base, id: 3, partySize: 2, status: "arrived" },
      { ...base, id: 4, time: "20:00", partySize: 6 },
    ],
    slots,
  );
  expect(lunch.guests).toBe(6);
  expect(lunch.slots[1]).toMatchObject({ reserved: 6, seats: 10, free: 4 });
  expect(lunch.slots[1].reservations.map(({ id }) => id)).toEqual([2, 3, 1]);
  // Cupo reducido después de reservar: nunca hay lugares negativos.
  expect(dinner.slots[1]).toMatchObject({ reserved: 6, seats: 4, free: 0 });
});

test("un horario que no existe ese día queda sin cupo", () => {
  const [lunch] = buildMeals(DAY, [], slots);
  expect(lunch.slots[0]).toMatchObject({ time: "12:00", seats: 0, free: 0 });
});

test("salta domingo y lunes", () => {
  expect(adjacentServiceDay("2027-01-02", 1)).toBe("2027-01-05");
  expect(adjacentServiceDay("2027-01-05", -1)).toBe("2027-01-02");
  expect(adjacentServiceDay("2027-01-03", 1)).toBe("2027-01-05");
});

test("solo se cancela una reserva sin llegada registrada", () => {
  expect(allowedActions("booked")).toContain("cancel");
  expect(allowedActions("arrived")).not.toContain("cancel");
  expect(allowedActions("no_show")).not.toContain("cancel");
  expect(allowedActions("cancelled")).toEqual([]);
});

test("antes del día de la reserva no se marca la llegada, pero sí se deshace", () => {
  const tomorrow = "2026-12-31";
  expect(disabledActions("booked", tomorrow, DAY)).toEqual([
    "arrived",
    "no_show",
  ]);
  expect(disabledActions("arrived", tomorrow, DAY)).toEqual(["no_show"]);
  expect(disabledActions("no_show", tomorrow, DAY)).toEqual(["arrived"]);
  expect(disabledActions("booked", DAY, DAY)).toEqual([]);
  expect(disabledActions("booked", DAY, tomorrow)).toEqual([]);
});

test("repetir una acción la deshace", () => {
  expect(statusAfter("booked", "arrived")).toBe("arrived");
  expect(statusAfter("arrived", "arrived")).toBe("booked");
  expect(statusAfter("arrived", "no_show")).toBe("no_show");
  expect(statusAfter("booked", "cancel")).toBe("cancelled");
});

test("escribe el día completo, sin moverlo de fecha", () => {
  expect(longDayLabel(DAY)).toBe("miércoles 30 de diciembre");
});
