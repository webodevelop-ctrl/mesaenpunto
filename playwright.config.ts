import { randomInt } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:3000";

// Cada proceso usa una IP ficticia (198.18.0.0/15, reservada para pruebas):
// así, repetir los tests no agota los límites por dirección IP.
const testIp = `198.18.${randomInt(256)}.${randomInt(256)}`;

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL,
    extraHTTPHeaders: { "X-Forwarded-For": testIp },
    locale: "es",
    timezoneId: "Europe/Paris",
    trace: "on-first-retry",
  },
  // Solo Chromium, en tamaño de computadora y de teléfono.
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run dev",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
