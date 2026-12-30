import { cn } from "@/lib/utils";

export const BOOKING_FORM_ID = "booking";
export const BOOKING_DAY_ID = "booking-day";

/** Envía la barra de reserva desde cualquier lugar de la página. */
export function ReserveButton({ className }: { className?: string }) {
  return (
    <button
      type="submit"
      form={BOOKING_FORM_ID}
      className={cn(
        "cursor-pointer rounded-lg bg-primary font-semibold whitespace-nowrap text-white transition-colors duration-200 outline-none hover:bg-primary-deep focus-visible:ring-3 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white",
        className,
      )}
    >
      Reservar una mesa
    </button>
  );
}
