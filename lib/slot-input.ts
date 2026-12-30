import { invalid, isIntegerFrom, readObject, type Result } from "./input.ts";
import { DINNER_TIMES, LUNCH_TIMES, WEEKDAYS } from "./schedule.ts";

const SEATS_MESSAGE = "El cupo debe ser un número entero de 0 en adelante.";

export function parseNewSlot(
  body: unknown,
): Result<{ weekday: number; time: string; seats: number }> {
  const object = readObject(body, ["weekday", "time", "seats"]);
  if (!object.ok) return object;
  const { weekday, time, seats } = object.data;
  if (typeof weekday !== "number" || !WEEKDAYS.includes(weekday)) {
    return invalid("El día debe ser de martes (2) a sábado (6).");
  }
  if (
    typeof time !== "string" ||
    ![...LUNCH_TIMES, ...DINNER_TIMES].includes(time)
  ) {
    return invalid("La hora no es un horario del restaurante.");
  }
  if (!isIntegerFrom(0, seats)) return invalid(SEATS_MESSAGE);
  return { ok: true, data: { weekday, time, seats } };
}

export function parseSeats(body: unknown): Result<number> {
  const object = readObject(body, ["seats"]);
  if (!object.ok) return object;
  const { seats } = object.data;
  return isIntegerFrom(0, seats)
    ? { ok: true, data: seats }
    : invalid(SEATS_MESSAGE);
}

export type SeatsChange = { id: number; seats: number };

export function parseSeatsChanges(body: unknown): Result<SeatsChange[]> {
  if (!Array.isArray(body) || body.length === 0) {
    return invalid("El cuerpo debe ser una lista con al menos un horario.");
  }
  const changes = new Map<number, SeatsChange>();
  for (const entry of body) {
    const object = readObject(entry, ["id", "seats"]);
    if (!object.ok) return object;
    const { id, seats } = object.data;
    if (!isIntegerFrom(1, id)) {
      return invalid("El identificador no es válido.");
    }
    if (!isIntegerFrom(0, seats)) return invalid(SEATS_MESSAGE);
    if (changes.has(id)) return invalid("La lista repite un horario.");
    changes.set(id, { id, seats });
  }
  return { ok: true, data: [...changes.values()] };
}
