import { addDays, isoWeekday, isValidDay } from "./dates.ts";
import { invalid, isIntegerFrom, readObject, type Result } from "./input.ts";
import { RESTAURANT_PHONE } from "./restaurant.ts";
import { DINNER_TIMES, LUNCH_TIMES, WEEKDAYS } from "./schedule.ts";
import { parseField } from "./user-input.ts";

export const STATUSES = ["booked", "arrived", "no_show", "cancelled"] as const;
export type Status = (typeof STATUSES)[number];

export type NewReservation = {
  date: string;
  time: string;
  partySize: number;
  name: string;
  email: string | null;
  phone: string;
  source: "online" | "phone";
};

export const MAX_ONLINE_PARTY = 8;
export const MAX_DAYS_AHEAD = 60;

/** Un día que se puede reservar: reglas 2 a 4 de la sección 3 de SPEC.md. */
export function parseBookingDate(date: unknown, today: string): Result<string> {
  if (!isValidDay(date)) return invalid("La fecha no es válida.");
  // Los días `YYYY-MM-DD` se comparan bien como texto.
  if (date < today || date > addDays(today, MAX_DAYS_AHEAD)) {
    return invalid(
      `Se puede reservar desde hoy y hasta ${MAX_DAYS_AHEAD} días después.`,
    );
  }
  if (!WEEKDAYS.includes(isoWeekday(date))) {
    return invalid("El restaurante cierra los domingos y los lunes.");
  }
  return { ok: true, data: date };
}

/** Aplica las reglas 1 a 4 de la sección 3 de SPEC.md. `today` es de París. */
export function parseNewReservation(
  body: unknown,
  today: string,
): Result<NewReservation> {
  const object = readObject(body, [
    "date",
    "time",
    "partySize",
    "name",
    "email",
    "phone",
    "source",
  ]);
  if (!object.ok) return object;
  const { date, time, partySize, phone, source = "online" } = object.data;

  if (source !== "online" && source !== "phone") {
    return invalid("El origen de la reserva no es válido.");
  }
  if (!isIntegerFrom(1, partySize)) {
    return invalid("La reserva debe ser para 1 persona o más.");
  }
  if (source === "online" && partySize > MAX_ONLINE_PARTY) {
    return invalid(
      `Para más de ${MAX_ONLINE_PARTY} personas, llámanos al ${RESTAURANT_PHONE}.`,
    );
  }

  const day = parseBookingDate(date, today);
  if (!day.ok) return day;
  if (
    typeof time !== "string" ||
    ![...LUNCH_TIMES, ...DINNER_TIMES].includes(time)
  ) {
    return invalid("La hora no es un horario del restaurante.");
  }

  const name = parseField("name", object.data.name);
  if (!name.ok) return name;

  // Por teléfono, el correo es opcional.
  const rawEmail = object.data.email ?? "";
  let email: string | null = null;
  if (source === "online" || rawEmail !== "") {
    const parsed = parseField("email", rawEmail);
    if (!parsed.ok) return parsed;
    email = parsed.data;
  }

  const phoneText = typeof phone === "string" ? phone.trim() : "";
  const digits = phoneText.replace(/\D/g, "").length;
  if (!/^\+?[\d ().-]{6,30}$/.test(phoneText) || digits < 6 || digits > 15) {
    return invalid("El teléfono no es válido.");
  }

  return {
    ok: true,
    data: {
      date: day.data,
      time,
      partySize,
      name: name.data,
      email,
      phone: phoneText,
      source,
    },
  };
}

export function parseStatus(body: unknown): Result<Status> {
  const object = readObject(body, ["status"]);
  if (!object.ok) return object;
  const status = STATUSES.find((value) => value === object.data.status);
  return status
    ? { ok: true, data: status }
    : invalid("El estado no es válido.");
}
