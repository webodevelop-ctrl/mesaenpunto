import type { Status } from "./reservation-input.ts";

/**
 * Lugares libres de un horario en un día (reglas 5 a 7 de la sección 3 de
 * SPEC.md): el cupo menos las personas de las reservas no canceladas, nunca
 * negativo. `reservations` son solo las de ese día y horario. Una reserva se
 * acepta si su grupo cabe en este número, sin excepciones.
 */
export function freeSeats(
  seats: number,
  reservations: readonly { partySize: number; status: Status }[],
): number {
  const reserved = reservations
    .filter(({ status }) => status !== "cancelled")
    .reduce((sum, { partySize }) => sum + partySize, 0);
  return Math.max(seats - reserved, 0);
}
