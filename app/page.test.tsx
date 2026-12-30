// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import HomePage from "./page";

test("muestra el nombre del restaurante", () => {
  render(<HomePage />);
  expect(
    screen.getByRole("heading", { level: 1, name: "Chez Lina" }),
  ).toBeInTheDocument();
});
