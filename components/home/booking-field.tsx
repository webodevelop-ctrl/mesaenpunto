import { ChevronDown } from "lucide-react";
import type { BookingMonth } from "@/lib/booking-days";
import { MAX_ONLINE_PARTY } from "@/lib/reservation-input";
import { RESTAURANT_PHONE } from "@/lib/restaurant";
import { cn } from "@/lib/utils";

/** Un `select` nativo con su etiqueta adentro. */
export function BookingField({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<"select"> & { label: string }) {
  return (
    <label
      className={cn(
        "relative block rounded-lg bg-mist transition-colors hover:bg-mist-strong",
        className,
      )}
    >
      <span className="pointer-events-none absolute top-2.5 left-4 text-sm text-ink-soft">
        {label}
      </span>
      <select
        className="booking-field h-16 w-full cursor-pointer appearance-none truncate rounded-lg bg-transparent pt-6 pr-9 pl-4 text-lg font-semibold text-ink outline-none focus-visible:ring-3 focus-visible:ring-primary"
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 bottom-3.5 size-5 text-primary"
      />
    </label>
  );
}

/** Un campo de texto con el mismo aspecto que los de la barra. */
export function BookingInput({
  label,
  ...props
}: React.ComponentProps<"input"> & { label: string }) {
  return (
    <label className="relative block rounded-lg bg-mist transition-colors hover:bg-mist-strong">
      <span className="pointer-events-none absolute top-2.5 left-4 text-sm text-ink-soft">
        {label}
      </span>
      <input
        className="booking-field h-16 w-full rounded-lg bg-transparent px-4 pt-6 text-lg font-semibold text-ink outline-none focus-visible:ring-3 focus-visible:ring-primary"
        {...props}
      />
    </label>
  );
}

export function PartyOptions() {
  return (
    <>
      {Array.from({ length: MAX_ONLINE_PARTY }, (_, index) => (
        <option key={index} value={index + 1}>
          {index === 0 ? "1 persona" : `${index + 1} personas`}
        </option>
      ))}
      <option disabled value="">
        Más de {MAX_ONLINE_PARTY}: llama al {RESTAURANT_PHONE}
      </option>
    </>
  );
}

export function DayOptions({ months }: { months: BookingMonth[] }) {
  return months.map((month) => (
    <optgroup key={month.label} label={month.label}>
      {month.days.map((day) => (
        <option key={day.value} value={day.value}>
          {day.label}
        </option>
      ))}
    </optgroup>
  ));
}
