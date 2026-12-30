import { expect, test } from "vitest";
import { addDays, isoWeekday, isValidDay, todayInParis } from "./dates";

test.each([
  // Medianoche en invierno y en verano.
  ["2027-01-05T22:59:59Z", "2027-01-05"],
  ["2027-01-05T23:00:00Z", "2027-01-06"],
  ["2027-07-01T21:59:59Z", "2027-07-01"],
  ["2027-07-01T22:00:00Z", "2027-07-02"],
  // Cambios de hora: 28 de marzo y 31 de octubre de 2027.
  ["2027-03-27T23:00:00Z", "2027-03-28"],
  ["2027-03-28T21:59:59Z", "2027-03-28"],
  ["2027-03-28T22:00:00Z", "2027-03-29"],
  ["2027-10-30T22:00:00Z", "2027-10-31"],
  ["2027-10-31T22:59:59Z", "2027-10-31"],
  ["2027-10-31T23:00:00Z", "2027-11-01"],
])("a las %s, en París es %s", (instant, day) => {
  expect(todayInParis(new Date(instant))).toBe(day);
});

test("suma días sin saltos en los cambios de hora", () => {
  expect(addDays("2027-03-27", 2)).toBe("2027-03-29");
  expect(addDays("2027-10-30", 2)).toBe("2027-11-01");
  expect(addDays("2027-01-05", 60)).toBe("2027-03-06");
});

test("calcula el día de la semana ISO", () => {
  expect(isoWeekday("2027-01-04")).toBe(1);
  expect(isoWeekday("2027-01-10")).toBe(7);
});

test("reconoce solo días que existen", () => {
  expect(isValidDay("2028-02-29")).toBe(true);
  for (const value of [
    "2027-02-29",
    "2027-13-01",
    "2027-1-5",
    "0000-01-01",
    "2027-01-05T00:00",
    null,
    20270105,
  ]) {
    expect(isValidDay(value)).toBe(false);
  }
});
