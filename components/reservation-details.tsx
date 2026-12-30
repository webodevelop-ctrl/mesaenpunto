import { guestsLabel, longDayLabel } from "@/lib/day-service";
import { cn } from "@/lib/utils";

function Detail({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <dt className="text-ink-soft">{label}</dt>
      <dd className="mt-1 font-display text-4xl leading-[1.05] font-extrabold break-words tabular-nums md:text-5xl">
        {children}
      </dd>
    </div>
  );
}

/** Los datos de una reserva, en letra de titular. */
export function ReservationDetails({
  reservation,
  className,
}: {
  reservation: {
    reference: string;
    date: string;
    time: string;
    partySize: number;
    name: string;
  };
  className?: string;
}) {
  const day = longDayLabel(reservation.date);
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-x-4 gap-y-8 tabular-nums md:gap-x-6",
        className,
      )}
    >
      <Detail label="Día" className="col-span-2">
        {day[0].toUpperCase() + day.slice(1)}
      </Detail>
      <Detail label="Horario">{reservation.time}</Detail>
      <Detail label="Mesa para">{guestsLabel(reservation.partySize)}</Detail>
      <Detail label="A nombre de" className="max-md:col-span-2">
        {reservation.name}
      </Detail>
      <Detail label="Código" className="max-md:col-span-2">
        {reservation.reference}
      </Detail>
    </dl>
  );
}
