// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { SlotCard, type SlotReservation } from "./SlotCard";

const ana: SlotReservation = {
  id: 1,
  name: "Ana Demo",
  partySize: 4,
  phone: "+33 1 99 00 00 01",
  source: "online",
  status: "booked",
  emailStatus: null,
  actions: ["arrived", "no_show", "cancel"],
};
const luis: SlotReservation = {
  ...ana,
  id: 2,
  name: "Luis Demo",
  partySize: 1,
  source: "phone",
  status: "cancelled",
  actions: [],
};

function renderCard(
  reservations: SlotReservation[],
  props: { pendingIds?: number[]; reserved?: number } = {},
) {
  const onAction = vi.fn();
  render(
    <SlotCard
      time="20:00"
      reserved={4}
      seats={10}
      reservations={reservations}
      onAction={onAction}
      {...props}
    />,
  );
  return onAction;
}

test("muestra la hora, la ocupación y los datos de cada reserva", () => {
  renderCard([ana, luis]);
  const card = screen.getByRole("region", { name: "Horario 20:00" });
  expect(
    within(card).getByRole("heading", { name: "20:00" }),
  ).toBeInTheDocument();
  expect(within(card).getByText("4 de 10 lugares")).toBeInTheDocument();

  const [first, second] = within(card).getAllByRole("listitem");
  expect(first).toHaveTextContent("Ana Demo");
  expect(first).toHaveTextContent("4 personas");
  expect(first).toHaveTextContent("En línea · Reservada");
  expect(within(first).getByRole("link")).toHaveAttribute(
    "href",
    "tel:+33199000001",
  );
  expect(second).toHaveTextContent("1 persona ·");
  expect(second).toHaveTextContent("Por teléfono · Cancelada");
});

test.each([
  ["Llegó", "arrived"],
  ["No llegó", "no_show"],
  ["Cancelar", "cancel"],
])("%s avisa con la reserva y la acción", (label, action) => {
  const onAction = renderCard([ana]);
  fireEvent.click(screen.getByRole("button", { name: `${label}: Ana Demo` }));
  expect(onAction).toHaveBeenCalledExactlyOnceWith(1, action);
});

test("muestra las acciones permitidas y marca la actual", () => {
  renderCard([
    { ...ana, status: "arrived", actions: ["arrived", "no_show"] },
    luis,
  ]);
  expect(screen.getAllByRole("button")).toHaveLength(2);
  expect(
    screen.getByRole("button", { name: "Llegó: Ana Demo", pressed: true }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "No llegó: Ana Demo", pressed: false }),
  ).toBeInTheDocument();
});

test("deshabilita solo los botones de la reserva con un cambio en curso", () => {
  renderCard([ana, { ...ana, id: 3, name: "Eva Demo" }], { pendingIds: [1] });
  for (const button of screen.getAllByRole("button", { name: /Ana Demo/ })) {
    expect(button).toHaveAttribute("aria-disabled", "true");
  }
  for (const button of screen.getAllByRole("button", { name: /Eva Demo/ })) {
    expect(button).not.toHaveAttribute("aria-disabled", "true");
  }
});

test("avisa si el horario no tiene reservas", () => {
  renderCard([], { reserved: 0 });
  expect(screen.getByText("Sin reservas")).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

test("señala solo los correos que no se enviaron", () => {
  renderCard([
    { ...ana, emailStatus: "failed" },
    { ...ana, id: 3, name: "Eva Demo", emailStatus: "sent" },
  ]);
  const [first, second] = screen.getAllByRole("listitem");
  expect(first).toHaveTextContent("Correo no enviado");
  expect(second).not.toHaveTextContent("Correo no enviado");
});
