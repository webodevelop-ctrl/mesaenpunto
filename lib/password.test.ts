import { expect, test } from "vitest";
import { hashPassword, verifyPassword } from "./password";

test("verifica la contraseña correcta y rechaza las demás", async () => {
  const hash = await hashPassword("correct-password");
  expect(hash).not.toContain("correct-password");
  expect(await verifyPassword("correct-password", hash)).toBe(true);
  expect(await verifyPassword("another-password", hash)).toBe(false);
  expect(await verifyPassword("correct-password", "invalid")).toBe(false);
});

test("usa una sal distinta cada vez", async () => {
  expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
});
