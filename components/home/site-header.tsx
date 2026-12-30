"use client";

import { Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { RESTAURANT_PHONE, RESTAURANT_PHONE_LINK } from "@/lib/restaurant";
import { cn } from "@/lib/utils";
import { BookingSummary } from "./booking-summary";
import { ReserveButton } from "./reserve-button";

const LINKS = [
  { href: "#menu", label: "Menú" },
  { href: "#visit", label: "Horarios", more: " y dirección" },
];

/** Transparente al llegar y blanco al bajar, para no encimarse con el titular. */
export function SiteHeader() {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const update = () => setSolid(window.scrollY > 16);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const link =
    "rounded-sm underline-offset-[0.35em] outline-none hover:underline focus-visible:ring-3 focus-visible:ring-current";

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-4 px-4 transition-colors duration-300 md:h-20 md:gap-8 md:px-8",
        solid ? "bg-white text-ink" : "text-white",
      )}
    >
      <a
        href="#top"
        className={cn(
          link,
          "font-display text-2xl font-extrabold no-underline hover:no-underline md:text-3xl",
        )}
      >
        Chez Lina
      </a>
      <nav
        aria-label="Principal"
        className="ml-auto flex gap-4 font-medium md:gap-8"
      >
        {LINKS.map(({ href, label, more }) => (
          <a
            key={href}
            href={href}
            className={cn(link, "flex h-11 items-center whitespace-pre")}
          >
            {label}
            {more && <span className="hidden lg:inline">{more}</span>}
          </a>
        ))}
      </nav>
      <a
        href={RESTAURANT_PHONE_LINK}
        aria-label={`Llamar al ${RESTAURANT_PHONE}`}
        className={cn(
          link,
          "flex h-11 items-center gap-1.5 font-medium md:hidden",
        )}
      >
        <Phone aria-hidden className="size-4" />
        Llamar
      </a>
      <BookingSummary layout="stacked" className="hidden md:block" />
      <ReserveButton className="hidden h-12 px-6 md:block" />
    </header>
  );
}
