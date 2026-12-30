"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { BOOKING_DAY_ID, BOOKING_FORM_ID } from "./reserve-button";
import { useBookingChoice } from "./use-booking-choice";

/**
 * Lo que va a enviar el botón de al lado, cuando la barra ya no está a la
 * vista. Lleva a la barra para cambiarlo.
 */
export function BookingSummary({
  layout,
  className,
}: {
  layout: "line" | "stacked";
  className?: string;
}) {
  const choice = useBookingChoice();
  const [away, setAway] = useState(false);

  useEffect(() => {
    const form = document.getElementById(BOOKING_FORM_ID);
    if (!form || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setAway(!entry.isIntersecting),
      // Detrás del encabezado, la barra ya no se ve.
      { rootMargin: "-80px 0px 0px 0px" },
    );
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  if (!choice || !away) return null;

  return (
    <a
      href={`#${BOOKING_DAY_ID}`}
      className={cn(
        "group rounded-sm text-sm tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-primary",
        className,
      )}
    >
      {layout === "line" ? (
        <>
          <span className="min-w-0 truncate">
            {choice.day} · {choice.party} · {choice.time}
          </span>{" "}
          <span className="font-semibold text-primary underline decoration-2 underline-offset-[0.3em]">
            Cambiar
          </span>
        </>
      ) : (
        <>
          <span className="sr-only">Cambiar: </span>
          <span className="block font-semibold">{choice.day}</span>{" "}
          <span className="block text-ink-soft underline-offset-[0.3em] group-hover:underline">
            {choice.party} · {choice.time}
          </span>
        </>
      )}
    </a>
  );
}
