"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { ReservationDetails } from "@/components/reservation-details";
import {
  RESTAURANT_ADDRESS,
  RESTAURANT_MAP_LINK,
  RESTAURANT_PHONE,
  RESTAURANT_PHONE_LINK,
} from "@/lib/restaurant";
import { cn } from "@/lib/utils";
import { PublicHeader } from "@/components/public-header";

export type ConfirmedReservation = {
  reference: string;
  date: string;
  time: string;
  partySize: number;
  name: string;
  email: string;
};

const link =
  "rounded-sm font-semibold text-primary underline decoration-2 underline-offset-[0.3em] outline-none hover:decoration-4 focus-visible:ring-3 focus-visible:ring-primary";

export function BookingConfirmation({
  reservation,
}: {
  reservation: ConfirmedReservation;
}) {
  const title = useRef<HTMLHeadingElement>(null);

  // Reemplaza al formulario: la vista vuelve arriba y el foco, al título.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    title.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="bg-white text-ink">
      <PublicHeader overPhoto />
      <main>
        <div className="relative h-[42svh] min-h-64 overflow-hidden bg-ink md:h-[54svh]">
          <Image
            src="/photos/table-reserved.jpg"
            alt="Mesa de noche con una vela encendida y un letrero que dice «Reserved»"
            fill
            loading="eager"
            sizes="(max-aspect-ratio: 3/2) 100vh, 100vw"
            className="object-cover object-[49%_34%]"
          />
          <div className="absolute inset-0 bg-ink/15" />
        </div>
        <section className="px-4 py-12 md:px-8 md:py-16">
          <h1
            ref={title}
            tabIndex={-1}
            className="font-display text-5xl leading-[0.95] font-extrabold text-balance outline-none md:text-8xl"
          >
            Tu mesa está reservada.
          </h1>
          <p className="mt-6 max-w-[60ch] text-lg md:text-xl">
            Recibirás un correo con la confirmación en{" "}
            <strong className="font-semibold wrap-anywhere">
              {reservation.email}
            </strong>
            .
          </p>
          <div className="mt-14 grid gap-14 md:grid-cols-12 md:gap-6">
            <ReservationDetails
              reservation={reservation}
              className="md:col-span-7"
            />
            <div className="space-y-8 text-lg md:col-span-4 md:col-start-9">
              <div>
                <h2 className="text-xl font-semibold">Dirección</h2>
                <address className="mt-2 not-italic">
                  {RESTAURANT_ADDRESS.street}
                  <br />
                  {RESTAURANT_ADDRESS.city}
                </address>
                <a
                  href={RESTAURANT_MAP_LINK}
                  className={cn(link, "mt-1 inline-block py-2")}
                >
                  Cómo llegar
                </a>
              </div>
              <div>
                <h2 className="text-xl font-semibold">¿Algo cambió?</h2>
                <p className="mt-2">
                  Cancela con el enlace del correo o llámanos al{" "}
                  <a
                    href={RESTAURANT_PHONE_LINK}
                    className={cn(link, "whitespace-nowrap tabular-nums")}
                  >
                    {RESTAURANT_PHONE}
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="px-4 pt-4 pb-12 text-ink-soft md:px-8">
        Foto de ambiente, de Pexels. No muestra el restaurante.
      </footer>
    </div>
  );
}
