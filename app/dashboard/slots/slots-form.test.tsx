// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { forgetDrafts, SlotsForm } from "./slots-form";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const fetchDouble = vi.fn();
const slots = [
  { id: 1, weekday: 2, time: "12:00", seats: 10 },
  { id: 2, weekday: 3, time: "20:00", seats: 10 },
];

beforeEach(() => {
  forgetDrafts();
  router.replace.mockClear();
  fetchDouble.mockReset();
  vi.stubGlobal("fetch", fetchDouble);
  render(<SlotsForm initialSlots={slots} />);
});

const tuesday = () => screen.getByLabelText("Martes, 12:00");
const type = (value: string) =>
  fireEvent.change(tuesday(), { target: { value } });
const save = () =>
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

test("guarda solo los cupos que cambiaron", async () => {
  fetchDouble.mockResolvedValueOnce(
    Response.json([{ ...slots[0], seats: 0 }, slots[1]]),
  );
  type("0");
  expect(screen.getByText("1 sin guardar")).toBeInTheDocument();
  save();
  expect(await screen.findByText("Cupos guardados")).toBeInTheDocument();
  expect(fetchDouble.mock.lastCall?.[1].method).toBe("PUT");
  expect(JSON.parse(fetchDouble.mock.lastCall?.[1].body)).toEqual([
    { id: 1, seats: 0 },
  ]);
  expect(tuesday()).toHaveValue("0");
});

test("volver al valor guardado no cuenta como cambio", () => {
  type("8");
  type("10");
  expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
});

test.each(["", "-1", "2.5", "x"])("no envía un cupo inválido: %j", (value) => {
  type(value);
  save();
  expect(screen.getByRole("alert")).toHaveTextContent("número entero");
  expect(screen.getByRole("alert")).toHaveTextContent("Martes, 12:00");
  expect(tuesday()).toHaveFocus();
  expect(fetchDouble).not.toHaveBeenCalled();
});

test("si falla, conserva lo escrito", async () => {
  fetchDouble.mockRejectedValueOnce(new TypeError("network"));
  type("8");
  save();
  expect(await screen.findByRole("alert")).toHaveTextContent("No hay conexión");
  expect(tuesday()).toHaveValue("8");
});

test("sin sesión, lleva a /login", async () => {
  fetchDouble.mockResolvedValueOnce(Response.json({}, { status: 401 }));
  type("8");
  save();
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
});

test.each(["a", "button"])("pide confirmación al salir por <%s>", (tag) => {
  const confirm = vi.fn().mockReturnValue(false);
  vi.stubGlobal("confirm", confirm);
  const exit = document.body.appendChild(document.createElement(tag));
  exit.setAttribute(tag === "a" ? "href" : "data-leaves-page", "#");
  expect(fireEvent.click(exit)).toBe(true);
  type("8");
  expect(fireEvent.click(exit)).toBe(false);
  expect(confirm).toHaveBeenCalledOnce();

  confirm.mockReturnValue(true);
  expect(fireEvent.click(exit)).toBe(true);
  expect(tuesday()).toHaveValue("10");
  exit.remove();
});

test("conserva lo escrito si se vuelve a la página", () => {
  type("8");
  cleanup();
  render(<SlotsForm initialSlots={slots} />);
  expect(tuesday()).toHaveValue("8");
});
