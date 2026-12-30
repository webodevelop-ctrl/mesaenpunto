import { addDays, isoWeekday } from "./dates.ts";
import type { Status } from "./reservation-input.ts";
import type { Reservation } from "./reservations.ts";
import { DINNER_TIMES, LUNCH_TIMES, WEEKDAYS } from "./schedule.ts";
import type { Slot } from "./slots.ts";

/** Lo que la gestión usa de una reserva. */
export type DayReservation = Pick<
  Reservation,
  | "id"
  | "time"
  | "partySize"
  | "name"
  | "phone"
  | "source"
  | "status"
  | "emailStatus"
>;

export type ReservationAction = "arrived" | "no_show" | "cancel";

export type ServiceSlot = {
  time: string;
  /** Personas de las reservas no canceladas. */
  reserved: number;
  /** Cupo; 0 si el horario ya no existe. */
  seats: number;
  /** Lugares libres, nunca negativos. */
  free: number;
  /** En el orden recibido, con las canceladas al final. */
  reservations: DayReservation[];
};

export type Meal = { title: string; guests: number; slots: ServiceSlot[] };

export function isServiceDay(day: string): boolean {
  return WEEKDAYS.includes(isoWeekday(day));
}

/** El día de atención más cercano, antes (-1) o después (1). */
export function adjacentServiceDay(day: string, step: 1 | -1): string {
  let next = addDays(day, step);
  while (!isServiceDay(next)) next = addDays(next, step);
  return next;
}

/** Almuerzo y cena de un día, según las reglas 5 a 7 de SPEC.md. */
export function buildMeals(
  day: string,
  reservations: readonly DayReservation[],
  slots: readonly Slot[],
): Meal[] {
  const weekday = isoWeekday(day);
  const build = (title: string, times: readonly string[]): Meal => {
    const mealSlots = times.map((time) => {
      const own = reservations.filter((item) => item.time === time);
      const active = own.filter((item) => item.status !== "cancelled");
      const reserved = active.reduce((sum, item) => sum + item.partySize, 0);
      const seats =
        slots.find((slot) => slot.weekday === weekday && slot.time === time)
          ?.seats ?? 0;
      return {
        time,
        reserved,
        seats,
        free: Math.max(seats - reserved, 0),
        reservations: [
          ...active,
          ...own.filter((item) => item.status === "cancelled"),
        ],
      };
    });
    return {
      title,
      guests: mealSlots.reduce((sum, slot) => sum + slot.reserved, 0),
      slots: mealSlots,
    };
  };
  return [build("Almuerzo", LUNCH_TIMES), build("Cena", DINNER_TIMES)];
}

/** Solo se cancela una reserva `booked`; una cancelada no cambia más. */
export function allowedActions(status: Status): ReservationAction[] {
  if (status === "cancelled") return [];
  return status === "booked"
    ? ["arrived", "no_show", "cancel"]
    : ["arrived", "no_show"];
}

/** Repetir "Llegó" o "No llegó" lo deshace: la reserva vuelve a `booked`. */
export function statusAfter(status: Status, action: ReservationAction): Status {
  if (action === "cancel") return "cancelled";
  return status === action ? "booked" : action;
}

/**
 * Acciones a la vista, pero deshabilitadas: antes del día de la reserva no se
 * marca si el cliente llegó. Deshacer una marca puesta por error se puede.
 */
export function disabledActions(
  status: Status,
  day: string,
  today: string,
): ReservationAction[] {
  if (day <= today) return [];
  return allowedActions(status).filter((action) => {
    const next = statusAfter(status, action);
    return next === "arrived" || next === "no_show";
  });
}

export function guestsLabel(count: number): string {
  return `${count} ${count === 1 ? "persona" : "personas"}`;
}

// Los días son texto: UTC evita que el formato los corra a otra fecha.
const longDay = new Intl.DateTimeFormat("es", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** "miércoles 30 de diciembre" */
export function longDayLabel(day: string): string {
  return longDay.format(new Date(`${day}T00:00:00Z`)).replace(",", "");
}
