import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cancellationMail, confirmationMail, sendConfirmation } from "./mailer";
import type { Reservation } from "./reservations";

const { sendMail, createTransport, setEmailStatus } = vi.hoisted(() => {
  const sendMail = vi.fn();
  return {
    sendMail,
    createTransport: vi.fn<(options: object) => object>(() => ({ sendMail })),
    setEmailStatus: vi.fn(),
  };
});
vi.mock("nodemailer", () => ({ default: { createTransport } }));
vi.mock("./reservations.ts", () => ({ setEmailStatus }));

const reservation: Reservation = {
  id: 7,
  reference: "ABC234",
  date: "2027-02-18",
  time: "20:00",
  partySize: 4,
  name: "Ana <b>Prueba</b>",
  email: "ana@example.com",
  phone: "01 99 00 00 01",
  source: "online",
  status: "booked",
  emailStatus: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  vi.clearAllMocks();
  sendMail.mockResolvedValue({});
  vi.stubEnv("SMTP_HOST", "smtp.example.com");
  vi.stubEnv("SMTP_PORT", "1025");
  vi.stubEnv("SMTP_USER", "");
  vi.stubEnv("SMTP_PASSWORD", "");
  vi.stubEnv("MAIL_FROM", "Chez Lina <reservations@example.com>");
  vi.stubEnv("SITE_URL", "https://chezlina.example/");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test("la confirmación lleva los datos y el enlace, en las dos versiones", () => {
  const mail = confirmationMail(reservation, "TOKEN");
  expect(mail.subject).toBe(
    "[Chez Lina] Tu mesa del jueves 18 de febrero a las 20:00",
  );
  for (const version of [mail.text, mail.html]) {
    for (const text of [
      "jueves 18 de febrero",
      "20:00",
      "4 personas",
      "ABC234",
      "75000 Paris",
      "01 99 00 12 34",
      "https://chezlina.example/reservation/TOKEN",
    ]) {
      expect(version).toContain(text);
    }
  }
  expect(mail.html).not.toContain("<b>Prueba");
});

test("la cancelación no lleva enlace", () => {
  const mail = cancellationMail(reservation);
  expect(mail.subject).toBe("[Chez Lina] Tu reserva está cancelada");
  expect(mail.text).toContain("jueves 18 de febrero");
  expect(mail.text + mail.html).not.toContain("/reservation/");
});

test("envía por SMTP y lo anota", async () => {
  await sendConfirmation(reservation, "TOKEN");
  expect(createTransport.mock.lastCall![0]).toMatchObject({
    host: "smtp.example.com",
    port: 1025,
    secure: false,
  });
  expect(createTransport.mock.lastCall![0]).not.toHaveProperty("auth");
  expect(sendMail).toHaveBeenCalledWith(
    expect.objectContaining({
      from: "Chez Lina <reservations@example.com>",
      to: { name: "", address: "ana@example.com" },
    }),
  );
  expect(setEmailStatus).toHaveBeenCalledWith(7, "sent");
});

test.each(["SMTP_HOST", "SMTP_PORT", "MAIL_FROM"])(
  "sin %s, escribe el correo en el log",
  async (name) => {
    vi.stubEnv(name, "");
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    await sendConfirmation(reservation, "TOKEN");
    expect(createTransport).not.toHaveBeenCalled();
    expect(info.mock.lastCall![0]).toContain("Para: ana@example.com");
    expect(info.mock.lastCall![0]).toContain("/reservation/TOKEN");
    expect(setEmailStatus).toHaveBeenCalledWith(7, "failed");
  },
);

test("si falla el SMTP, lo anota sin datos personales en el log", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  sendMail.mockRejectedValue(
    Object.assign(new Error("ana@example.com rejected"), { code: "EENVELOPE" }),
  );
  await sendConfirmation(reservation, "TOKEN");
  expect(setEmailStatus).toHaveBeenCalledWith(7, "failed");
  expect(JSON.stringify(error.mock.calls)).toContain("EENVELOPE");
  expect(JSON.stringify(error.mock.calls)).not.toContain("ana@");
});

test("en producción, sin SITE_URL no se envía un enlace a localhost", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("SITE_URL", "");
  vi.stubEnv("NODE_ENV", "production");
  await sendConfirmation(reservation, "TOKEN");
  expect(sendMail).not.toHaveBeenCalled();
  expect(setEmailStatus).toHaveBeenCalledWith(7, "failed");
});

test("sin correo no hace nada, y un fallo de la base no lanza", async () => {
  await sendConfirmation({ ...reservation, email: null }, "TOKEN");
  expect(setEmailStatus).not.toHaveBeenCalled();
  vi.spyOn(console, "error").mockImplementation(() => {});
  setEmailStatus.mockRejectedValueOnce(new Error("db"));
  await expect(sendConfirmation(reservation, "TOKEN")).resolves.toBeUndefined();
});
