import { expect, test } from "@playwright/test";

// Responde aquí a las dos rutas de la API: la base de datos
// queda como estaba.
test("reserva desde la portada y ve la confirmación", async ({ page }) => {
  await page.route("**/api/availability**", (route) =>
    route.fulfill({
      json: [
        "12:00",
        "12:30",
        "13:00",
        "13:30",
        "19:30",
        "20:00",
        "20:30",
        "21:00",
      ].map((time) => ({ time, free: time === "12:30" ? 0 : 10 })),
    }),
  );
  await page.route("**/api/reservations", (route) =>
    route.fulfill({
      status: 201,
      json: { ...route.request().postDataJSON(), id: 1, reference: "ABC234" },
    }),
  );

  await page.goto("/");
  const bar = page.getByRole("form", { name: "Reservar una mesa" });
  await bar.getByLabel("Personas").selectOption("3");
  await bar.getByLabel("Horario").selectOption("19:30");
  await page
    .getByRole("button", { name: "Reservar una mesa" })
    .filter({ visible: true })
    .first()
    .click();

  await expect(page.getByRole("radio", { name: /19:30/ })).toBeChecked();
  await expect(page.getByRole("radio", { name: /12:30/ })).toBeDisabled();
  await page.getByRole("radio", { name: /20:30/ }).check();
  await page.getByLabel("Nombre").fill("Ana Prueba");
  await page.getByLabel("Correo").fill("ana@example.com");
  await page.getByRole("textbox", { name: "Teléfono" }).fill("01 99 00 00 01");
  await page.getByRole("button", { name: "Confirmar reserva" }).click();

  await expect(
    page.getByRole("heading", { name: "Tu mesa está reservada." }),
  ).toBeInViewport();
  await expect(page.getByRole("img", { name: /Mesa de noche/ })).toBeVisible();
  await expect(page.getByText("ABC234")).toBeVisible();
  await expect(page.getByText("3 personas")).toBeVisible();
});

test("la reserva no se desborda a lo ancho en 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/book");
  await expect(page.getByRole("radio").first()).toBeAttached();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
