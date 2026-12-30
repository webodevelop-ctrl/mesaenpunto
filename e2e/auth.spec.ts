import { expect, test, type Page } from "@playwright/test";

// La cuenta de demo la crea `npm run seed`.
async function login(page: Page, password: string) {
  await page.goto("/login");
  await page.getByLabel("Correo").fill("demo@example.com");
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test("sin sesión, la gestión lleva a /login y la API responde 401", async ({
  page,
  request,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL("/login");
  expect((await request.get("/api/users")).status()).toBe(401);
});

test("una contraseña incorrecta muestra un error", async ({ page }) => {
  await login(page, "wrong-password");
  await expect(
    page.getByText("El correo o la contraseña no son correctos."),
  ).toBeVisible();
  await expect(page).toHaveURL("/login");
});

test("el personal inicia y cierra sesión", async ({ page }) => {
  await login(page, "demo1234");
  await expect(page).toHaveURL("/dashboard");
  expect((await page.request.get("/api/users")).status()).toBe(200);

  await page.goto("/login");
  await expect(page).toHaveURL("/dashboard");

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/login");
  await page.goto("/dashboard");
  await expect(page).toHaveURL("/login");
});
