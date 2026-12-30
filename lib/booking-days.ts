import { addDays, isoWeekday, timeInParis, todayInParis } from "./dates.ts";
import { MAX_DAYS_AHEAD } from "./reservation-input.ts";
import { DINNER_TIMES, LUNCH_TIMES, WEEKDAYS } from "./schedule.ts";

export type BookingDay = { value: string; label: string };
export type BookingMonth = { label: string; days: BookingDay[] };

// Los días son texto: UTC evita que el formato los corra a otra fecha.
const dayFormat = new Intl.DateTimeFormat("es", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const monthFormat = new Intl.DateTimeFormat("es", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

/** Días que se pueden reservar, por mes. `today` es de París. */
export function bookingMonths(today: string): BookingMonth[] {
  const months: BookingMonth[] = [];
  for (let offset = 0; offset <= MAX_DAYS_AHEAD; offset++) {
    const value = addDays(today, offset);
    if (!WEEKDAYS.includes(isoWeekday(value))) continue;

    const date = new Date(`${value}T00:00:00Z`);
    const month = capitalize(monthFormat.format(date));
    if (months.at(-1)?.label !== month) months.push({ label: month, days: [] });

    const label = capitalize(dayFormat.format(date).replace(",", ""));
    months.at(-1)!.days.push({
      value,
      label: offset === 0 ? `Hoy, ${label.toLowerCase()}` : label,
    });
  }
  return months;
}

const PREFERRED_TIME = "20:00";

/**
 * Lo que la barra propone al llegar: las 20:00 o, si ya pasaron, el próximo
 * horario de hoy; después del último, el siguiente día de atención. Las horas
 * pasadas de hoy se pueden elegir igual (regla 3 de la sección 3 de SPEC.md).
 */
export function suggestedBooking(now = new Date()): {
  date: string;
  time: string;
} {
  const today = todayInParis(now);
  if (WEEKDAYS.includes(isoWeekday(today))) {
    const current = timeInParis(now);
    const time = [PREFERRED_TIME, ...LUNCH_TIMES, ...DINNER_TIMES].find(
      (option) => option > current,
    );
    if (time) return { date: today, time };
  }
  let date = addDays(today, 1);
  while (!WEEKDAYS.includes(isoWeekday(date))) date = addDays(date, 1);
  return { date, time: PREFERRED_TIME };
}
