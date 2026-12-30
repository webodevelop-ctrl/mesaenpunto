import type { Metadata } from "next";
import { requirePageUser } from "@/lib/page-session";
import { listSlots } from "@/lib/slots";
import { SlotsForm } from "./slots-form";

export const metadata: Metadata = { title: "Cupos · MesaEnPunto" };

export default async function SlotsPage() {
  await requirePageUser();
  return (
    <main className="px-4 pt-6 pb-32 md:px-8 md:pt-8">
      <h1 className="font-display text-4xl leading-none font-extrabold md:text-5xl">
        Cupos
      </h1>
      <p className="mt-4 max-w-prose text-ink-soft">
        Lugares por día y horario, todas las semanas. Con 0, el horario queda
        cerrado. Las reservas ya hechas se conservan.
      </p>
      <SlotsForm initialSlots={await listSlots()} />
    </main>
  );
}
