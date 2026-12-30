import { cn } from "@/lib/utils";

/**
 * Ocupación de un horario: cuántos lugares de su cupo están reservados.
 * El texto da el dato completo; la barra solo lo ilustra.
 */
export function CapacityGauge({
  label,
  reserved,
  seats,
  className,
}: {
  /** Lo que se mide, por ejemplo el horario: "20:00". */
  label: string;
  /** Lugares ocupados. Puede superar el cupo, si se redujo después. */
  reserved: number;
  /** Cupo del horario. Con 0, el horario está cerrado. */
  seats: number;
  className?: string;
}) {
  // La barra nunca se desborda, y un cupo de 0 no divide entre cero.
  const fill = reserved > 0 ? Math.min(reserved / seats, 1) * 100 : 0;

  return (
    <div className={cn("text-sm", className)}>
      <p className="flex items-baseline justify-between gap-4 tabular-nums">
        <span className="font-semibold">{label}</span>{" "}
        <span className="text-ink-soft">
          {reserved} de {seats} {seats === 1 ? "lugar" : "lugares"}
        </span>
      </p>
      <div
        aria-hidden
        data-slot="capacity-gauge-track"
        className="mt-1.5 h-2 overflow-hidden rounded-sm bg-mist-strong"
      >
        <div className="h-full bg-primary" style={{ width: `${fill}%` }} />
      </div>
    </div>
  );
}
