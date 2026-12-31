import { expect, test } from "vitest";
import { reservationsToCsv } from "./reservations-csv";

const HEADER = "\uFEFFHora,Personas,Nombre,Correo,Teléfono\r\n";
const ana = {
  time: "20:00",
  partySize: 4,
  name: "Ana Núñez",
  email: "ana@example.com",
  phone: "+33 1 99 00 00 01",
};

test("escribe una fila por reserva, con el correo vacío si falta", () => {
  expect(reservationsToCsv([ana, { ...ana, email: null }])).toBe(
    `${HEADER}20:00,4,Ana Núñez,ana@example.com,'+33 1 99 00 00 01\r\n` +
      "20:00,4,Ana Núñez,,'+33 1 99 00 00 01\r\n",
  );
});

test("sin reservas, deja solo el encabezado", () => {
  expect(reservationsToCsv([])).toBe(HEADER);
});

test.each([
  ["Núñez, Ana", '"Núñez, Ana"'],
  ['Ana "Nita"', '"Ana ""Nita"""'],
  ["Ana\nNúñez", '"Ana\nNúñez"'],
  ["=1+1", "'=1+1"],
  ["Ana;=1+1;", "Ana;'=1+1;"],
  ["Ana; +1", "Ana;' +1"],
  ['Ana;"=1+1', `"Ana;'""=1+1"`],
  ["Ana\n\n=1+1", `"Ana\n\n'=1+1"`],
  ["Ana-Eva", "Ana-Eva"],
  ["@SUM(A1,A2)", `"'@SUM(A1,A2)"`],
])("protege el nombre %j", (name, expected) => {
  expect(reservationsToCsv([{ ...ana, name }])).toContain(`,4,${expected},ana`);
});

test("protege un correo que parece una fórmula", () => {
  expect(reservationsToCsv([{ ...ana, email: "=a@example.com" }])).toContain(
    ",'=a@example.com,",
  );
});

test.each(["0199000001", "+33199000001", "+33-1-99-00-00-01"])(
  "exporta el teléfono %j como texto",
  (phone) => {
    expect(reservationsToCsv([{ ...ana, phone }])).toContain(`,'${phone}\r\n`);
  },
);
