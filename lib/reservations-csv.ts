import type { Reservation } from "./reservations.ts";

type CsvReservation = Pick<
  Reservation,
  "time" | "partySize" | "name" | "email" | "phone"
>;

const HEADER = ["Hora", "Personas", "Nombre", "Correo", "Teléfono"];

const quote = (value: string) =>
  /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

/**
 * El nombre y el correo los escribe el público: un apóstrofo delante evita que
 * una hoja de cálculo los ejecute como fórmula. El teléfono no lo necesita: solo
 * admite cifras y signos, y así conserva su "+".
 */
const asText = (value: string) =>
  /^\s*[=+\-@]/.test(value) ? `'${value}` : value;

export function reservationsToCsv(reservations: CsvReservation[]): string {
  const rows = reservations.map((item) => [
    item.time,
    String(item.partySize),
    asText(item.name),
    asText(item.email ?? ""),
    item.phone,
  ]);
  // Con la marca BOM, Excel reconoce UTF-8 y muestra bien los acentos.
  return (
    "\uFEFF" +
    [HEADER, ...rows].map((row) => `${row.map(quote).join(",")}\r\n`).join("")
  );
}
