import type { Metadata } from "next";
import Link from "next/link";
import { RESTAURANT_PHONE, RESTAURANT_PHONE_LINK } from "@/lib/restaurant";

export const metadata: Metadata = {
  title: "Página no encontrada · MesaEnPunto",
};

const link =
  "inline-block rounded-sm py-2 font-semibold underline decoration-2 underline-offset-[0.3em] outline-none hover:decoration-4 focus-visible:ring-3 focus-visible:ring-white";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col justify-between gap-16 bg-primary px-4 py-5 text-white md:p-8">
      <p className="font-display text-2xl font-extrabold md:text-3xl">
        Chez Lina
      </p>
      <div>
        <h1 className="max-w-[14ch] font-display text-5xl leading-[0.92] font-extrabold text-balance md:text-9xl">
          No encontramos esta página.
        </h1>
        <p className="mt-8 text-xl">
          Para reservar, también puedes llamar al{" "}
          <a href={RESTAURANT_PHONE_LINK} className={`${link} tabular-nums`}>
            {RESTAURANT_PHONE}
          </a>
          .
        </p>
        <Link href="/" className={`${link} mt-2 text-xl`}>
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
