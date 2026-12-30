import type { Reservation } from "./reservations.ts";

/** Lo que ve quien abre el enlace del correo: sin id, correo ni teléfono. */
export type TokenReservation = Pick<
  Reservation,
  "reference" | "date" | "time" | "partySize" | "name"
> & {
  /** `closed`: el restaurante ya marcó si el cliente llegó o no. */
  state: "active" | "cancelled" | "past" | "closed";
};

/** `today` es de París: se puede cancelar hasta el día de la reserva. */
export function toTokenReservation(
  { reference, date, time, partySize, name, status }: Reservation,
  today: string,
): TokenReservation {
  const state =
    status === "cancelled"
      ? "cancelled"
      : date < today
        ? "past"
        : status === "booked"
          ? "active"
          : "closed";
  return { reference, date, time, partySize, name, state };
}

/** Los 32 bytes de `createReservation`, en base64url. */
export const isCancelToken = (value: string) => /^[\w-]{43}$/.test(value);
