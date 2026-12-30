import { expect, test } from "@playwright/test";

test("la página de inicio carga en español", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Chez Lina/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(
    page.getByRole("heading", { level: 1, name: "Reserva tu mesa en línea" }),
  ).toBeVisible();
});

test("reservar está a la vista al llegar y al final de la página", async ({
  page,
}) => {
  await page.goto("/");
  const reserve = page
    .getByRole("button", { name: "Reservar una mesa" })
    .filter({ visible: true })
    .first();
  await expect(reserve).toBeInViewport();
  await page.locator("footer").scrollIntoViewIfNeeded();
  await expect(reserve).toBeInViewport();
});

test("el botón lleva a la reserva con lo elegido en la barra", async ({
  page,
}) => {
  await page.goto("/");
  const form = page.getByRole("form", { name: "Reservar una mesa" });
  await form.getByLabel("Personas").selectOption("4");
  await form.getByLabel("Horario").selectOption("19:30");
  const date = await form.getByLabel("Día").inputValue();
  await page
    .getByRole("button", { name: "Reservar una mesa" })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL(/\/book\?/);
  const query = new URL(page.url()).searchParams;
  expect(Object.fromEntries(query)).toEqual({
    party: "4",
    date,
    time: "19:30",
  });
});

test("la página no se desborda a lo ancho en 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("lejos de la barra se ve lo que se va a enviar y se puede cambiar", async ({
  page,
}) => {
  await page.goto("/");
  const form = page.getByRole("form", { name: "Reservar una mesa" });
  await form.getByLabel("Personas").selectOption("5");
  const summary = page
    .getByRole("link", { name: /Cambiar/ })
    .filter({ visible: true });
  await expect(summary).toHaveCount(0);
  await page.locator("footer").scrollIntoViewIfNeeded();
  await expect(summary).toContainText("5 personas");
  await summary.click();
  await expect(form.getByLabel("Día")).toBeFocused();
  await expect(form).toBeInViewport();
});

test("una dirección que no existe lleva de vuelta al inicio", async ({
  page,
}) => {
  const response = await page.goto("/no-existe");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "No encontramos esta página." }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Volver al inicio" }).click();
  await expect(page).toHaveURL("/");
});
