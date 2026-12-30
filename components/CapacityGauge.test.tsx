// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { CapacityGauge } from "./CapacityGauge";

test.each([
  { reserved: 0, seats: 10, text: "0 de 10 lugares", width: "0%" },
  { reserved: 6, seats: 10, text: "6 de 10 lugares", width: "60%" },
  { reserved: 10, seats: 10, text: "10 de 10 lugares", width: "100%" },
  // El cupo bajó después de reservar: el texto dice la verdad, la barra no se desborda.
  { reserved: 6, seats: 4, text: "6 de 4 lugares", width: "100%" },
  { reserved: 0, seats: 0, text: "0 de 0 lugares", width: "0%" },
  { reserved: 2, seats: 0, text: "2 de 0 lugares", width: "100%" },
  { reserved: 1, seats: 1, text: "1 de 1 lugar", width: "100%" },
])("muestra $text", ({ reserved, seats, text, width }) => {
  const { container } = render(
    <CapacityGauge label="20:00" reserved={reserved} seats={seats} />,
  );
  expect(screen.getByText("20:00")).toBeInTheDocument();
  expect(screen.getByText(text)).toBeInTheDocument();
  const bar = container.querySelector<HTMLElement>(
    '[data-slot="capacity-gauge-track"] > div',
  );
  expect(bar?.style.width).toBe(width);
});
