import type { Metadata } from "next";
import { bookingMonths, suggestedBooking } from "@/lib/booking-days";
import { todayInParis } from "@/lib/dates";
import { MAX_ONLINE_PARTY, parseBookingDate } from "@/lib/reservation-input";
import { DINNER_TIMES, LUNCH_TIMES } from "@/lib/schedule";
import { BookingFlow } from "./booking-flow";

export const metadata: Metadata = {
  title: "Reservar una mesa · Chez Lina",
  description:
    "Elige el día, las personas y el horario de tu mesa en Chez Lina, bistró francés en París.",
};

/** Recibe lo elegido en la barra de la portada; lo que no vale se ignora. */
export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { date, party, time } = await searchParams;
  const now = new Date();
  const today = todayInParis(now);
  const suggested = suggestedBooking(now);
  const day = parseBookingDate(date, today);
  const partySize = Number(party);

  return (
    <BookingFlow
      months={bookingMonths(today)}
      initial={{
        date: day.ok ? day.data : suggested.date,
        partySize:
          Number.isInteger(partySize) &&
          partySize >= 1 &&
          partySize <= MAX_ONLINE_PARTY
            ? partySize
            : 2,
        time:
          [...LUNCH_TIMES, ...DINNER_TIMES].find((item) => item === time) ?? "",
      }}
    />
  );
}
