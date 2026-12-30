import { expect, test, type Page } from "@playwright/test";
import { todayInParis } from "../lib/dates.ts";
import { adjacentServiceDay } from "../lib/day-service.ts";

const TODAY = todayInParis();
const NEXT_SERVICE_DAY = adjacentServiceDay(TODAY, 1);

// Lee los datos reales, pero responde aquí a cada cambio: la base de datos y
// los datos de demo quedan como estaban.
async function openDashboard(page: Page, day = NEXT_SERVICE_DAY) {
  const ana = {
    id: 1,
    time: "20:00",
    partySize: 4,
    name: "Ana Prueba",
    phone: "01 99 00 00 01",
    source: "online",
    status: "booked",
  };
  let reservations = [ana];
  await page.route("**/api/reservations**", async (route) => {
    const method = route.request().method();
    if (method === "GET") return route.fulfill({ json: reservations });
    const body = route.request().postDataJSON();
    if (method === "PATCH") {
      reservations = reservations.map((item) => ({ ...item, ...body }));
      return route.fulfill({ json: reservations[0] });
    }
    const created = { ...body, id: 2, reference: "ABC234", status: "booked" };
    reservations = [...reservations, created];
    return route.fulfill({ status: 201, json: created });
  });

  await page.goto("/login");
  await page.getByLabel("Correo").fill("demo@example.com");
  await page.getByLabel("Contraseña").fill("demo1234");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/dashboard");
  await page.goto(`/dashboard?date=${day}`);
  await expect(page.getByText("Ana Prueba")).toBeVisible();
  return {
    addOnline: () => {
      reservations = [...reservations, { ...ana, id: 3, name: "Luis Prueba" }];
    },
  };
}

test("marca una llegada y cancela con confirmación", async ({ page }) => {
  // La llegada solo se marca desde el día de la reserva.
  await openDashboard(page, TODAY);
  const arrived = page.getByRole("button", {
    name: "Llegó: Ana Prueba",
    exact: true,
  });
  await arrived.click();
  await expect(arrived).toHaveAttribute("aria-pressed", "true");
  await arrived.click();
  await expect(arrived).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("button", { name: "Cancelar: Ana Prueba" }).click();
  await page.getByRole("button", { name: "Cancelar reserva" }).click();
  await expect(page.getByText("Cancelada", { exact: true })).toBeVisible();
  await expect(arrived).toHaveCount(0);
});

test("una reserva nueva aparece en 5 segundos o menos", async ({ page }) => {
  const { addOnline } = await openDashboard(page);
  addOnline();
  await expect(page.getByText("Luis Prueba")).toBeVisible({ timeout: 5000 });
});

test("agrega una reserva por teléfono", async ({ page }) => {
  await openDashboard(page);
  await page.getByRole("button", { name: "Agregar reserva" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Personas").fill("3");
  await dialog.getByRole("radio", { name: /19:30/ }).check();
  await dialog.getByLabel("Nombre").fill("Eva Prueba");
  await dialog.getByRole("textbox", { name: "Teléfono" }).fill("0199000002");
  await dialog.getByRole("button", { name: "Agregar reserva" }).click();
  await expect(dialog.getByText("Reserva agregada")).toBeVisible();
  await dialog.getByRole("button", { name: "Listo" }).click();
  await expect(page.getByText("Eva Prueba", { exact: true })).toBeVisible();
});

test("cambia un cupo", async ({ page }) => {
  await openDashboard(page);
  await page.route("**/api/slots", async (route) => {
    if (route.request().method() === "GET") return route.continue();
    const slots = await (await page.request.get("/api/slots")).json();
    const [change] = route.request().postDataJSON();
    return route.fulfill({
      json: slots.map((slot: { id: number }) =>
        slot.id === change.id ? { ...slot, ...change } : slot,
      ),
    });
  });
  await page.getByRole("link", { name: "Cupos" }).click();
  const field = page.getByLabel("Martes, 12:00");
  await field.fill("37");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Cupos guardados")).toBeVisible();
  await expect(field).toHaveValue("37");
});
