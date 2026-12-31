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
 * una hoja de cálculo los ejecute como fórmula. También dentro del valor: con
 * configuración francesa o española, Excel separa las celdas por ";", sin
 * respetar las comillas de un archivo separado por comas.
 */
const asText = (value: string) =>
  value.replace(/(^|[;\t\r\n])(?=(?:[^\S\t\r\n]|")*[=+\-@])/g, "$1'");

/** Siempre como texto: un número perdería el 0 inicial o el "+". */
const phoneAsText = (phone: string) => `'${phone}`;

export function reservationsToCsv(reservations: CsvReservation[]): string {
  const rows = reservations.map((item) => [
    item.time,
    String(item.partySize),
    asText(item.name),
    asText(item.email ?? ""),
    phoneAsText(item.phone),
  ]);
  // Con la marca BOM, Excel reconoce UTF-8 y muestra bien los acentos.
  return (
    "\uFEFF" +
    [HEADER, ...rows].map((row) => `${row.map(quote).join(",")}\r\n`).join("")
  );
}
