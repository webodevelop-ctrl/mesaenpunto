import type { BookingMonth } from "@/lib/booking-days";
import { MAX_ONLINE_PARTY } from "@/lib/reservation-input";
import { RESTAURANT_PHONE } from "@/lib/restaurant";
import { DINNER_TIMES, LUNCH_TIMES } from "@/lib/schedule";
import { BookingField, DayOptions } from "./booking-field";
import {
  BOOKING_DAY_ID,
  BOOKING_FORM_ID,
  ReserveButton,
} from "./reserve-button";

// Un formulario GET sin JavaScript: /book recibe lo elegido en la dirección.
export function BookingForm({
  months,
  suggested,
}: {
  months: BookingMonth[];
  suggested: { date: string; time: string };
}) {
  return (
    <form
      id={BOOKING_FORM_ID}
      action="/book"
      aria-label="Reservar una mesa"
      className="grid grid-cols-2 gap-2 rounded-xl bg-white p-2 md:grid-cols-[1.4fr_1.05fr_0.75fr_auto] lg:grid-cols-[1.35fr_1.15fr_1fr_auto]"
    >
      <BookingField
        id={BOOKING_DAY_ID}
        label="Día"
        name="date"
        defaultValue={suggested.date}
        className="col-span-2 md:col-span-1"
      >
        <DayOptions months={months} />
      </BookingField>
      <BookingField label="Personas" name="party" defaultValue="2">
        {Array.from({ length: MAX_ONLINE_PARTY }, (_, index) => (
          <option key={index} value={index + 1}>
            {index === 0 ? "1 persona" : `${index + 1} personas`}
          </option>
        ))}
        <option disabled value="">
          Más de {MAX_ONLINE_PARTY}: llama al {RESTAURANT_PHONE}
        </option>
      </BookingField>
      <BookingField label="Horario" name="time" defaultValue={suggested.time}>
        <optgroup label="Almuerzo">
          {LUNCH_TIMES.map((time) => (
            <option key={time}>{time}</option>
          ))}
        </optgroup>
        <optgroup label="Cena">
          {DINNER_TIMES.map((time) => (
            <option key={time}>{time}</option>
          ))}
        </optgroup>
      </BookingField>
      {/* En el teléfono, este botón es el fijo de abajo. */}
      <ReserveButton className="hidden h-16 px-5 text-lg md:block lg:px-8" />
    </form>
  );
}
