import type { Metadata } from "next";
import Image from "next/image";
import { BookingForm } from "@/components/home/booking-form";
import { BookingSummary } from "@/components/home/booking-summary";
import { ClosingDayField } from "@/components/home/closing-day-field";
import { MenuList } from "@/components/home/menu-list";
import { ReserveButton } from "@/components/home/reserve-button";
import { Reveal } from "@/components/home/reveal";
import { SiteHeader } from "@/components/home/site-header";
import { bookingMonths, suggestedBooking } from "@/lib/booking-days";
import { todayInParis } from "@/lib/dates";
import { DESSERTS, MAINS, STARTERS } from "@/lib/menu";
import { MAX_ONLINE_PARTY } from "@/lib/reservation-input";
import {
  RESTAURANT_ADDRESS,
  RESTAURANT_MAP_LINK,
  RESTAURANT_PHONE,
  RESTAURANT_PHONE_LINK,
} from "@/lib/restaurant";
import { DINNER_TIMES, LUNCH_TIMES } from "@/lib/schedule";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Chez Lina, bistró francés en París · MesaEnPunto",
  description:
    "Reserva tu mesa en línea en Chez Lina, bistró francés en París. De martes a sábado, almuerzo y cena.",
};

// Los días que se pueden reservar dependen de la fecha de cada visita.
export const dynamic = "force-dynamic";

const inlineLink =
  "rounded-sm underline decoration-2 underline-offset-[0.3em] outline-none hover:decoration-4 focus-visible:ring-3 focus-visible:ring-white";

function Photo({
  src,
  alt,
  sizes,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  className: string;
}) {
  return (
    <Reveal
      effect="uncover"
      className={cn("relative overflow-hidden rounded-xl", className)}
    >
      <Image
        src={`/photos/${src}`}
        alt={alt}
        fill
        sizes={sizes}
        className="object-cover"
      />
    </Reveal>
  );
}

/** Junto a un plato del menú, una foto de banco parece ese plato. */
function PhotoNote() {
  return <p className="mt-3 text-sm text-ink-soft">Foto de ambiente</p>;
}

function Times({ title, times }: { title: string; times: readonly string[] }) {
  return (
    <Reveal>
      <h3 className="text-xl font-semibold">{title}</h3>
      <ul className="mt-3 grid w-fit grid-cols-2 gap-x-6 font-display text-5xl leading-[1.1] font-extrabold tabular-nums md:text-6xl">
        {times.map((time) => (
          <li key={time}>{time}</li>
        ))}
      </ul>
    </Reveal>
  );
}

export default function HomePage() {
  const now = new Date();
  const months = bookingMonths(todayInParis(now));

  return (
    <div id="top" className="bg-white text-ink">
      <SiteHeader />

      <main>
        <section
          data-hero
          className="relative flex min-h-svh flex-col justify-between overflow-hidden bg-ink px-4 pt-20 pb-24 text-white md:px-8 md:pt-24 md:pb-8"
        >
          <div className="hero-photo">
            <Image
              src="/photos/table-reserved.jpg"
              alt="Mesa de noche con una vela encendida y un letrero que dice «Reserved»"
              fill
              preload
              sizes="(max-aspect-ratio: 3/2) 170vh, 125vw"
              className="object-cover object-[49%_0%]"
            />
          </div>
          <div className="hero-dim absolute inset-0 bg-ink/15" />
          <h1 className="hero-title relative font-display font-extrabold">
            Reserva tu <br className="md:hidden" />
            mesa <br className="hidden md:block" />
            en línea
          </h1>
          <div className="relative rounded-xl bg-white text-ink">
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 px-6 pt-3 md:pt-4 md:pb-1">
              <p className="font-semibold md:text-lg">
                Bistró francés en París
              </p>
              {/* En el teléfono, la lista de personas ya lo dice. */}
              <p className="hidden text-ink-soft md:block">
                ¿Son más de {MAX_ONLINE_PARTY}? Llama al{" "}
                <a
                  href={RESTAURANT_PHONE_LINK}
                  className={cn(
                    inlineLink,
                    "font-semibold text-primary tabular-nums focus-visible:ring-primary",
                  )}
                >
                  {RESTAURANT_PHONE}
                </a>
              </p>
            </div>
            <BookingForm months={months} suggested={suggestedBooking(now)} />
          </div>
          {/* Aquí, y no al final, para que el teclado llegue desde la barra. */}
          <div
            data-booking-dock
            className="fixed inset-x-0 bottom-0 z-20 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-ink md:hidden"
          >
            <BookingSummary
              layout="line"
              className="-mt-2 mb-1 flex h-11 items-center justify-between gap-4"
            />
            <ReserveButton className="h-14 w-full text-lg" />
          </div>
        </section>

        <section className="px-4 py-24 md:px-8 md:py-36">
          <Reveal>
            <p className="max-w-[22ch] font-display text-4xl leading-[1.05] font-bold text-balance md:text-7xl">
              Un bistró francés en París, abierto de martes a sábado.
            </p>
          </Reveal>
          <div className="mt-14 grid gap-4 md:mt-24 md:grid-cols-12 md:gap-6">
            <Photo
              src="dining-room-table-for-two.jpg"
              alt="Mesa para dos iluminada en un salón en penumbra"
              sizes="(min-width: 768px) 66vw, 100vw"
              className="aspect-4/3 md:col-span-8 md:aspect-3/2"
            />
            <Photo
              src="kitchen-evening.jpg"
              alt="Una persona cocina de espaldas, vista por una ventana"
              sizes="(min-width: 768px) 33vw, 75vw"
              className="ml-auto aspect-4/5 w-3/4 md:col-span-4 md:mt-40 md:aspect-auto md:w-full"
            />
          </div>
        </section>

        <section id="menu" className="scroll-mt-20 px-4 md:px-8">
          <Reveal>
            <h2 className="font-display text-7xl leading-none font-extrabold md:text-9xl">
              Menú
            </h2>
          </Reveal>
          <div className="mt-14 grid gap-16 md:mt-20 md:grid-cols-12 md:gap-x-6 md:gap-y-32">
            <MenuList section={STARTERS} className="md:col-span-6" />
            <Photo
              src="dining-room-evening.jpg"
              alt="Mesas puestas en un salón vacío, de noche"
              sizes="(min-width: 768px) 42vw, 100vw"
              className="aspect-3/2 md:col-span-5 md:col-start-8 md:aspect-auto"
            />
            <div className="md:col-span-12">
              <Photo
                src="steak-frites.jpg"
                alt="Carne con papas fritas; una mano termina el plato con hierbas"
                sizes="100vw"
                className="-mx-4 aspect-4/3 rounded-none md:-mx-8 md:aspect-21/9"
              />
              <PhotoNote />
            </div>
            <MenuList section={MAINS} split className="md:col-span-12" />
            <div className="md:col-span-5">
              <Photo
                src="creme-brulee.jpg"
                alt="Crème brûlée en el momento de caramelizar el azúcar"
                sizes="(min-width: 768px) 42vw, 100vw"
                className="aspect-4/5"
              />
              <PhotoNote />
            </div>
            <MenuList
              section={DESSERTS}
              className="self-center md:col-span-6 md:col-start-7"
            />
          </div>
        </section>

        <section
          id="visit"
          className="mt-24 scroll-mt-16 bg-primary px-4 py-24 text-white md:mt-36 md:scroll-mt-20 md:px-8 md:py-32"
        >
          <Reveal>
            <h2 className="max-w-[14ch] font-display text-5xl leading-[0.95] font-extrabold text-balance md:text-8xl">
              De martes a sábado, almuerzo y cena.
            </h2>
            <p className="mt-6 text-xl">Cerramos domingo y lunes.</p>
          </Reveal>
          <div className="mt-16 grid gap-14 md:mt-24 md:grid-cols-12 md:gap-6">
            <div className="grid gap-12 md:col-span-7 md:gap-10 lg:grid-cols-2 lg:gap-6">
              <Times title="Almuerzo" times={LUNCH_TIMES} />
              <Times title="Cena" times={DINNER_TIMES} />
            </div>
            <Reveal className="space-y-10 text-xl md:col-span-4 md:col-start-9">
              <div>
                <h3 className="font-semibold">Dirección</h3>
                <address className="mt-2 text-2xl leading-snug not-italic">
                  {RESTAURANT_ADDRESS.street}
                  <br />
                  {RESTAURANT_ADDRESS.city}
                </address>
                <a
                  href={RESTAURANT_MAP_LINK}
                  className={cn(inlineLink, "mt-1 inline-block py-2 text-lg")}
                >
                  Cómo llegar
                </a>
              </div>
              <div>
                <h3 className="font-semibold">Teléfono</h3>
                <a
                  href={RESTAURANT_PHONE_LINK}
                  className={cn(
                    inlineLink,
                    "mt-2 inline-block text-2xl tabular-nums",
                  )}
                >
                  {RESTAURANT_PHONE}
                </a>
                <p className="mt-3 text-lg text-pretty">
                  ¿Son más de {MAX_ONLINE_PARTY}? Llámanos y anotamos la mesa.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="relative flex min-h-[85svh] items-end overflow-hidden bg-ink px-4 py-16 text-white md:px-8 md:py-20">
          <Image
            src="/photos/bar-glasses.jpg"
            alt="Copas colgadas sobre la barra, en luz ámbar"
            fill
            sizes="(max-aspect-ratio: 3/2) 130vh, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-ink/45" />
          <Reveal className="relative w-full">
            <h2 className="max-w-[12ch] font-display text-6xl leading-[0.92] font-extrabold text-balance md:text-9xl">
              Elige el día. Nosotros ponemos la mesa.
            </h2>
            <div className="mt-10 flex gap-2 rounded-xl bg-white p-2 max-md:not-has-[select]:hidden md:w-fit">
              <ClosingDayField
                months={months}
                className="flex-1 md:w-72 md:flex-none"
              />
              <ReserveButton className="hidden h-16 px-8 text-lg md:block" />
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="flex flex-col gap-3 bg-white px-4 pt-12 pb-[calc(9rem+env(safe-area-inset-bottom))] text-ink-soft md:flex-row md:justify-between md:px-8 md:pb-12">
        <p>
          <span className="font-semibold text-ink">Chez Lina</span>,{" "}
          {RESTAURANT_ADDRESS.street}, {RESTAURANT_ADDRESS.city}
        </p>
        <p>
          Fotos de ambiente, de Pexels. No muestran el restaurante, sus platos
          ni su equipo.
        </p>
      </footer>
    </div>
  );
}
