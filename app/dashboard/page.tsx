import type { Metadata } from "next";
import { isValidDay, todayInParis } from "@/lib/dates";
import { requirePageUser } from "@/lib/page-session";
import { listReservations } from "@/lib/reservations";
import { listSlots } from "@/lib/slots";
import { AddAccountDialog } from "./add-account-dialog";
import { DayNav } from "./day-nav";
import { ServiceDay } from "./service-day";

export const metadata: Metadata = { title: "Servicio · MesaEnPunto" };

export default async function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  const user = await requirePageUser();
  const requested = (await searchParams).date;
  const today = todayInParis();
  const day = isValidDay(requested) ? requested : today;
  const [reservations, slots] = await Promise.all([
    listReservations(day),
    listSlots(),
  ]);

  return (
    <main className="px-4 pt-5 pb-32 md:px-8 md:pt-8 lg:pb-16">
      <DayNav day={day} today={today} />
      <ServiceDay
        key={day}
        day={day}
        today={today}
        initialReservations={reservations.map((item) => ({
          id: item.id,
          time: item.time,
          partySize: item.partySize,
          name: item.name,
          phone: item.phone,
          source: item.source,
          status: item.status,
          emailStatus: item.emailStatus,
        }))}
        initialSlots={slots}
      />
      <footer className="mt-16 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t pt-6">
        <p className="text-sm text-ink-soft">
          Sesión de <span className="font-medium text-ink">{user.name}</span>
        </p>
        <AddAccountDialog />
      </footer>
    </main>
  );
}
