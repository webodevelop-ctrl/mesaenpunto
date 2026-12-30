import { expect, test } from "@playwright/test";

// Responde aquí a las rutas del enlace: la base de datos queda como estaba.
test("ve su reserva desde el enlace y la cancela", async ({ page }) => {
  const reservation = {
    reference: "ABC234",
    date: "2027-02-18",
    time: "20:00",
    partySize: 4,
    name: "Ana Prueba",
    state: "active",
  };
  let cancels = 0;
  await page.route("**/api/reservations/token/**", (route) => {
    if (route.request().method() === "POST") {
      cancels++;
      reservation.state = "cancelled";
    }
    return route.fulfill({ json: reservation });
  });

  await page.goto("/reservation/abc");
  await expect(page.getByText("Jueves 18 de febrero")).toBeVisible();
  await page.getByRole("button", { name: "Cancelar reserva" }).click();
  expect(cancels).toBe(0);
  await page.getByRole("button", { name: "Sí, cancelar" }).click();
  await expect(
    page.getByRole("heading", { name: "Tu reserva está cancelada." }),
  ).toBeVisible();
  expect(cancels).toBe(1);
});

test("un enlace mal formado se explica", async ({ page }) => {
  await page.goto("/reservation/abc");
  await expect(
    page.getByRole("heading", { name: "Este enlace no es válido." }),
  ).toBeVisible();
});
