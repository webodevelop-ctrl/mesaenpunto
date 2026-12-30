// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { LoginForm } from "./login-form";

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const fetchDouble = vi.fn();

beforeEach(() => {
  router.replace.mockClear();
  fetchDouble.mockReset();
  vi.stubGlobal("fetch", fetchDouble);
});

function submit() {
  render(<LoginForm />);
  fireEvent.change(screen.getByLabelText("Correo"), {
    target: { value: "lina@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Contraseña"), {
    target: { value: "a-long-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

test("lleva a la gestión al iniciar sesión", async () => {
  fetchDouble.mockResolvedValueOnce(new Response(null, { status: 204 }));
  submit();
  await waitFor(() =>
    expect(router.replace).toHaveBeenCalledWith("/dashboard"),
  );
  expect(JSON.parse(fetchDouble.mock.lastCall?.[1].body)).toEqual({
    email: "lina@example.com",
    password: "a-long-password",
  });
});

test("muestra el error y permite reintentar", async () => {
  fetchDouble.mockResolvedValueOnce(
    Response.json(
      { error: { message: "Datos incorrectos." } },
      { status: 401 },
    ),
  );
  submit();
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Datos incorrectos.",
  );
  expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
  expect(router.replace).not.toHaveBeenCalled();
});

test("avisa si falla la conexión", async () => {
  fetchDouble.mockRejectedValueOnce(new TypeError("network"));
  submit();
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "No pudimos iniciar sesión.",
  );
});
