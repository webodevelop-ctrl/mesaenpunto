import { CapacityGauge } from "@/components/CapacityGauge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { Status } from "@/lib/reservation-input";
import type { Reservation } from "@/lib/reservations";
import { cn } from "@/lib/utils";

export type SlotAction = "arrived" | "no_show" | "cancel";

export type SlotReservation = Pick<
  Reservation,
  "id" | "name" | "partySize" | "phone" | "source" | "status" | "emailStatus"
> & {
  /** Acciones permitidas ahora. Las decide quien usa la tarjeta. */
  actions: readonly SlotAction[];
  /** De las permitidas, las que se muestran deshabilitadas. */
  disabledActions?: readonly SlotAction[];
};

/** Para devolver el foco a una reserva cuando su botón desaparece. */
export const reservationElementId = (id: number) => `reservation-${id}`;

const STATUS_LABELS: Record<Status, string> = {
  booked: "Reservada",
  arrived: "Llegó",
  no_show: "No llegó",
  cancelled: "Cancelada",
};

const SOURCE_LABELS: Record<Reservation["source"], string> = {
  online: "En línea",
  phone: "Por teléfono",
};

const ACTIONS = [
  {
    action: "arrived",
    label: "Llegó",
    variant: "outline",
    pressed:
      "border-primary bg-primary text-white hover:bg-primary/80 hover:text-white",
  },
  {
    action: "no_show",
    label: "No llegó",
    variant: "outline",
    pressed: "border-ink bg-ink text-white hover:bg-ink/80 hover:text-white",
  },
  { action: "cancel", label: "Cancelar", variant: "ghost", pressed: undefined },
] as const;

function occupancyLabel(reserved: number, seats: number): string {
  if (seats === 0) return "Horario cerrado";
  if (reserved === 0) return "Sin reservas";
  return reserved < seats ? "Ocupación" : "Lleno";
}

/** Un horario del servicio del día, con su ocupación y sus reservas. */
export function SlotCard({
  time,
  reserved,
  seats,
  reservations,
  pendingIds = [],
  onAction,
  className,
}: {
  time: string;
  /** Lugares ocupados, ya sumados según las reglas del cupo. */
  reserved: number;
  seats: number;
  reservations: readonly SlotReservation[];
  /** Reservas con un cambio en curso: sus botones se deshabilitan. */
  pendingIds?: readonly number[];
  /**
   * Solo avisa del clic. "Llegó" y "No llegó" son interruptores: un clic en el
   * que ya está marcado pide deshacerlo. Cancelar necesita una confirmación.
   */
  onAction: (id: number, action: SlotAction) => void;
  className?: string;
}) {
  return (
    <Card role="region" aria-label={`Horario ${time}`} className={className}>
      <CardHeader className="flex items-center gap-5">
        <h3 className="font-display text-3xl leading-none font-extrabold tabular-nums">
          {time}
        </h3>
        <CapacityGauge
          label={occupancyLabel(reserved, seats)}
          reserved={reserved}
          seats={seats}
          className="min-w-0 flex-1"
        />
      </CardHeader>
      {reservations.length > 0 && (
        <CardContent>
          <ul className="divide-y">
            {reservations.map((reservation) => (
              <ReservationRow
                key={reservation.id}
                reservation={reservation}
                pending={pendingIds.includes(reservation.id)}
                onAction={onAction}
              />
            ))}
          </ul>
        </CardContent>
      )}
    </Card>
  );
}

function ReservationRow({
  reservation: {
    id,
    name,
    partySize,
    phone,
    source,
    status,
    emailStatus,
    actions,
    disabledActions = [],
  },
  pending,
  onAction,
}: {
  reservation: SlotReservation;
  pending: boolean;
  onAction: (id: number, action: SlotAction) => void;
}) {
  const buttons = ACTIONS.filter(({ action }) => actions.includes(action));

  return (
    <li
      id={reservationElementId(id)}
      tabIndex={-1}
      className="flex flex-col gap-x-6 gap-y-2 py-3 outline-none first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0 text-base lg:text-sm">
        <p
          className={cn(
            "font-semibold wrap-anywhere",
            status === "cancelled" && "text-ink-soft line-through",
          )}
        >
          {name}
        </p>
        <p className="text-ink-soft tabular-nums">
          {partySize} {partySize === 1 ? "persona" : "personas"} ·{" "}
          <a
            href={`tel:${phone.replace(/[^\d+]/g, "")}`}
            className="-my-3 inline-block rounded-sm py-3 whitespace-nowrap underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-current"
          >
            {phone}
          </a>
        </p>
        <p className="text-ink-soft">
          {SOURCE_LABELS[source]} ·{" "}
          <span className="font-medium text-ink">{STATUS_LABELS[status]}</span>
        </p>
        {emailStatus === "failed" && (
          <p className="font-medium text-destructive">Correo no enviado</p>
        )}
      </div>
      {buttons.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {buttons.map(({ action, label, variant, pressed }) => (
            <Button
              key={action}
              variant={variant}
              size="touch"
              className={cn(action === status && pressed)}
              aria-pressed={action === "cancel" ? undefined : action === status}
              disabled={pending || disabledActions.includes(action)}
              // Conserva el foco del teclado mientras se guarda.
              focusableWhenDisabled
              aria-label={`${label}: ${name}`}
              onClick={() => onAction(id, action)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
    </li>
  );
}
