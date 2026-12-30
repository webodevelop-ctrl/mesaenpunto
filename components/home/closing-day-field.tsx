"use client";

import type { BookingMonth } from "@/lib/booking-days";
import { BookingField, DayOptions } from "./booking-field";
import { chooseDay, useBookingChoice } from "./use-booking-choice";

/**
 * El día de la barra, también al final de la página. No tiene `name`: cambia
 * el campo de la barra, que es el que se envía. Sin JavaScript no aparece.
 */
export function ClosingDayField({
  months,
  className,
}: {
  months: BookingMonth[];
  className?: string;
}) {
  const choice = useBookingChoice();
  if (!choice) return null;

  return (
    <BookingField
      label="Día"
      value={choice.date}
      onChange={(event) => chooseDay(event.target.value)}
      className={className}
    >
      <DayOptions months={months} />
    </BookingField>
  );
}
