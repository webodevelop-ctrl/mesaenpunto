import { expect, test } from "vitest";
import { parseNewReservation } from "./reservation-input";

const TUESDAY = "2027-01-05";
const online = {
  date: TUESDAY,
  time: "19:30",
  partySize: 2,
  name: " Noa ",
  email: "Noa@Example.com",
  phone: "+33 1 99 00 00 01",
};
const byPhone = { ...online, source: "phone" };

const accepts = (body: unknown, today = TUESDAY) =>
  parseNewReservation(body, today).ok;

test("normaliza los datos y marca el origen en línea", () => {
  expect(parseNewReservation(online, TUESDAY)).toEqual({
    ok: true,
    data: {
      ...online,
      name: "Noa",
      email: "noa@example.com",
      source: "online",
    },
  });
});

test("en línea acepta de 1 a 8 personas; por teléfono, también más", () => {
  expect(accepts({ ...online, partySize: 1 })).toBe(true);
  expect(accepts({ ...online, partySize: 8 })).toBe(true);
  expect(accepts({ ...online, partySize: 0 })).toBe(false);
  expect(accepts({ ...online, partySize: 9 })).toBe(false);
  expect(accepts({ ...online, partySize: 2.5 })).toBe(false);
  expect(accepts({ ...byPhone, partySize: 9 })).toBe(true);
  expect(accepts({ ...byPhone, partySize: 0 })).toBe(false);
});

test("acepta desde hoy hasta 60 días después", () => {
  expect(accepts(online)).toBe(true);
  expect(accepts({ ...online, date: "2027-03-06" })).toBe(true);
  // Ayer y hoy + 61, ambos en martes: el rechazo es por la fecha.
  expect(accepts(online, "2027-01-06")).toBe(false);
  expect(accepts({ ...online, date: "2027-03-09" }, "2027-01-07")).toBe(false);
});

test("rechaza domingo, lunes y las horas que no existen", () => {
  expect(accepts({ ...online, date: "2027-01-10" })).toBe(false);
  expect(accepts({ ...online, date: "2027-01-11" })).toBe(false);
  expect(accepts({ ...online, time: "14:00" })).toBe(false);
  expect(accepts({ ...online, time: "19:30:00" })).toBe(false);
});

test("el correo es opcional solo por teléfono", () => {
  expect(accepts({ ...online, email: undefined })).toBe(false);
  expect(accepts({ ...online, email: "" })).toBe(false);
  expect(accepts({ ...byPhone, email: "invalid" })).toBe(false);
  for (const email of [undefined, null, ""]) {
    expect(parseNewReservation({ ...byPhone, email }, TUESDAY)).toMatchObject({
      ok: true,
      data: { email: null },
    });
  }
});

test.each([
  null,
  [],
  {},
  { ...online, name: "" },
  { ...online, phone: "123" },
  { ...online, phone: "call me please" },
  { ...online, date: "2027-02-30" },
  { ...online, source: "walk-in" },
  { ...online, status: "arrived" },
  { ...online, reference: "ABC234" },
])("rechaza datos no válidos: %j", (body) => {
  expect(accepts(body)).toBe(false);
});
