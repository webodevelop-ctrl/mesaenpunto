import type { APIRequestContext } from "@playwright/test";
import { expect, test } from "./booking-fixture";

// Recorridos con la base y el correo locales, sin respuestas simuladas.
const MAILPIT = "http://localhost:8025/api/v1";

/** El texto del primer correo que llegó a esa dirección. */
async function receivedMail(request: APIRequestContext, to: string) {
  let id = "";
  await expect
    .poll(
      async () => {
        const response = await request.get(`${MAILPIT}/search`, {
          params: { query: `to:"${to}"` },
        });
        const { messages } = await response.json();
        id = messages[0]?.ID ?? "";
        return messages.length;
      },
      { message: `Correo para ${to} en Mailpit`, timeout: 15_000 },
    )
    .toBe(1);
  const response = await request.get(`${MAILPIT}/message/${id}`);
  return (await response.json()) as { Subject: string; Text: string };
}

test("reserva, recibe el correo y cancela desde su enlace", async ({
  page,
  request,
  baseURL,
  booking,
}) => {
  const slot = await booking.findFreeSlot(0);
  const partySize = 3;

  await page.goto("/");
  const bar = page.getByRole("form", { name: "Reservar una mesa" });
  await bar.getByLabel("Día").selectOption(slot.date);
  await bar.getByLabel("Personas").selectOption(String(partySize));
  await bar.getByLabel("Horario").selectOption(slot.time);
  await page
    .getByRole("button", { name: "Reservar una mesa" })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL(/\/book\?/);

  const time = page.getByRole("radio", { name: new RegExp(slot.time) });
  await expect(time).toBeChecked();
  await page.getByLabel("Nombre").fill("Prueba E2E");
  await page.getByLabel("Correo").fill(booking.email);
  await page.getByRole("textbox", { name: "Teléfono" }).fill("01 99 00 00 01");
  const created = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/reservations") &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Confirmar reserva" }).click();
  const response = await created;
  expect(response.status()).toBe(201);
  const reservation: { id: number; reference: string } = await response.json();
  booking.track(reservation.id);

  await expect(
    page.getByRole("heading", { name: "Tu mesa está reservada." }),
  ).toBeVisible();
  await expect(page.getByText(reservation.reference)).toBeVisible();
  expect(await booking.freeSeats(slot)).toBe(slot.seats - partySize);

  const mail = await receivedMail(request, booking.email);
  const day = new Date(`${slot.date}T00:00:00Z`)
    .toLocaleDateString("es", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    })
    .replace(",", "");
  expect(mail.Subject).toBe(
    `[Chez Lina] Tu mesa del ${day} a las ${slot.time}`,
  );
  const link = mail.Text.match(/https?:\/\/\S+\/reservation\/[\w-]+/)?.[0];
  expect(link, "El correo trae el enlace").toBeDefined();
  expect(new URL(link!).origin).toBe(new URL(baseURL!).origin);

  const cancelRequests: string[] = [];
  page.on("request", (sent) => {
    if (sent.method() === "POST" && sent.url().endsWith("/cancel")) {
      cancelRequests.push(sent.url());
    }
  });
  const status = async () => {
    const stored = await booking.staff.get(
      `/api/reservations/${reservation.id}`,
    );
    return (await stored.json()).status;
  };

  // Abrir el enlace no cancela nada.
  await page.goto(link!);
  const cancel = page.getByRole("button", { name: "Cancelar reserva" });
  await expect(cancel).toBeVisible();
  await expect(page.getByText(reservation.reference)).toBeVisible();
  expect(await status()).toBe("booked");
  expect(await booking.freeSeats(slot)).toBe(slot.seats - partySize);

  // Arrepentirse en el diálogo tampoco.
  await cancel.click();
  await page.getByRole("button", { name: "Conservar la reserva" }).click();
  await expect(cancel).toBeVisible();
  expect(cancelRequests).toEqual([]);
  expect(await status()).toBe("booked");
  expect(await booking.freeSeats(slot)).toBe(slot.seats - partySize);

  await cancel.click();
  await page.getByRole("button", { name: "Sí, cancelar" }).click();
  const cancelled = page.getByRole("heading", {
    name: "Tu reserva está cancelada.",
  });
  await expect(cancelled).toBeVisible();
  expect(cancelRequests).toHaveLength(1);
  expect(await status()).toBe("cancelled");
  expect(await booking.freeSeats(slot)).toBe(slot.seats);

  await page.reload();
  await expect(cancelled).toBeVisible();
  await expect(cancel).toHaveCount(0);
});

test("un horario sin lugares muestra Lleno", async ({ page, booking }) => {
  const slot = await booking.findFreeSlot(1);
  // En línea se aceptan hasta 8 personas por reserva.
  let remaining = await booking.freeSeats(slot);
  while (remaining > 0) {
    const partySize = Math.min(remaining, 8);
    await booking.book(slot, partySize);
    remaining -= partySize;
  }
  expect(await booking.freeSeats(slot)).toBe(0);

  // Para una persona: se deshabilita porque no queda ningún lugar.
  await page.goto(`/book?date=${slot.date}&party=1`);
  const full = page.getByRole("radio", { name: new RegExp(slot.time) });
  await expect(full).toBeDisabled();
  await expect(full).toHaveAccessibleName(/Lleno/);

  // Otro horario que la API da por libre se puede elegir.
  const response = await page.request.get(
    `/api/availability?date=${slot.date}`,
  );
  const other = ((await response.json()) as { time: string; free: number }[])
    .filter((item) => item.time !== slot.time)
    .find((item) => item.free > 0);
  expect(other, "Hace falta otro horario libre ese día").toBeDefined();
  const open = page.getByRole("radio", { name: new RegExp(other!.time) });
  await expect(open).toBeEnabled();
  await expect(open).not.toHaveAccessibleName(/Lleno/);
});
