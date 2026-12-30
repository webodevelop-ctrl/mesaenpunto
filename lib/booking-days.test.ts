import { expect, test } from "vitest";
import { bookingMonths, suggestedBooking } from "./booking-days";
import { isoWeekday } from "./dates";

const days = (today: string) =>
  bookingMonths(today).flatMap((month) => month.days);

test("ofrece desde hoy hasta hoy + 60 días, sin domingos ni lunes", () => {
  // 2026-12-30 es miércoles; 60 días después, 2027-02-28 es domingo.
  const values = days("2026-12-30").map((day) => day.value);
  expect(values[0]).toBe("2026-12-30");
  expect(values.at(-1)).toBe("2027-02-27");
  expect(values.every((day) => ![1, 7].includes(isoWeekday(day)))).toBe(true);
});

test("incluye el día 60 cuando el restaurante abre", () => {
  // 2027-01-02 es sábado; 60 días después, 2027-03-03 es miércoles.
  expect(days("2027-01-02").at(-1)?.value).toBe("2027-03-03");
});

test("si hoy está cerrado, empieza el siguiente día de atención", () => {
  const [first] = days("2027-01-03");
  expect(first.value).toBe("2027-01-05");
  expect(first.label).not.toContain("Hoy");
});

test("agrupa por mes y señala hoy", () => {
  const months = bookingMonths("2026-12-30");
  expect(months.map((month) => month.label)).toEqual([
    "Diciembre de 2026",
    "Enero de 2027",
    "Febrero de 2027",
  ]);
  expect(months[0].days[0].label).toBe("Hoy, mié 30 dic");
});

// En invierno, París va una hora adelante de UTC; en verano, dos.
test.each([
  [
    "por la mañana, las 20:00 de hoy",
    "2026-12-30T09:00Z",
    "2026-12-30",
    "20:00",
  ],
  [
    "a las 20:00 en punto, el siguiente",
    "2026-12-30T19:00Z",
    "2026-12-30",
    "20:30",
  ],
  [
    "a las 20:45, el último horario",
    "2026-12-30T19:45Z",
    "2026-12-30",
    "21:00",
  ],
  ["después del último, mañana", "2026-12-30T20:00Z", "2026-12-31", "20:00"],
  ["el sábado de noche, el martes", "2027-01-02T21:00Z", "2027-01-05", "20:00"],
  [
    "un día cerrado, el siguiente abierto",
    "2027-01-04T10:00Z",
    "2027-01-05",
    "20:00",
  ],
  [
    "después de medianoche en París, el día nuevo",
    "2026-12-29T23:30Z",
    "2026-12-30",
    "20:00",
  ],
  ["en horario de verano", "2026-07-01T18:10Z", "2026-07-01", "20:30"],
])("propone %s", (_, now, date, time) => {
  expect(suggestedBooking(new Date(now))).toEqual({ date, time });
});
