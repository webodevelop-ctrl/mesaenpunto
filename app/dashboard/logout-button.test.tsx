// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { LogoutButton } from "./logout-button";

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => router.replace.mockClear());

function click(status: number) {
  const fetchDouble = vi.fn().mockResolvedValue(new Response(null, { status }));
  vi.stubGlobal("fetch", fetchDouble);
  render(<LogoutButton />);
  fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));
  expect(fetchDouble).toHaveBeenCalledWith("/api/auth", { method: "DELETE" });
}

test.each([204, 401])("con %i lleva a /login", async (status) => {
  click(status);
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
});

test("avisa si no se pudo cerrar la sesión", async () => {
  click(500);
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cerrar"),
  );
  expect(router.replace).not.toHaveBeenCalled();
});
