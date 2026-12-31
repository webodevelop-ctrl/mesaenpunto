"use client";

import { Download, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { reservationElementId, SlotCard } from "@/components/SlotCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { callApi } from "@/lib/client-api";
import { todayInParis } from "@/lib/dates";
import {
  allowedActions,
  buildMeals,
  disabledActions,
  type DayReservation,
  guestsLabel,
  isServiceDay,
  type ReservationAction,
  statusAfter,
} from "@/lib/day-service";
import type { Status } from "@/lib/reservation-input";
import type { Slot } from "@/lib/slots";
import { cn } from "@/lib/utils";
import { PhoneReservationDialog } from "./phone-reservation-dialog";

// Con la espera de la respuesta, un cambio aparece en menos de 5 segundos.
const REFRESH_MS = 3000;

const clock = new Intl.DateTimeFormat("es", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Paris",
});

export function ServiceDay({
  day,
  today: initialToday,
  initialReservations,
  initialSlots,
}: {
  day: string;
  today: string;
  initialReservations: DayReservation[];
  initialSlots: Slot[];
}) {
  const router = useRouter();
  const [reservations, setReservations] = useState(initialReservations);
  const [slots, setSlots] = useState(initialSlots);
  const [today, setToday] = useState(initialToday);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<number[]>([]);
  const [cancelling, setCancelling] = useState<DayReservation | null>(null);
  const [confirming, setConfirming] = useState(false);
  // Aumenta al empezar y al terminar un cambio: una lectura que se cruzó con
  // uno se descarta, para que no muestre el estado anterior.
  const changes = useRef(0);

  const refresh = useCallback(async () => {
    const before = changes.current;
    const [reservationsResult, slotsResult] = await Promise.all([
      callApi<DayReservation[]>(`/api/reservations?date=${day}`),
      callApi<Slot[]>("/api/slots"),
    ]);
    if (!reservationsResult.ok || !slotsResult.ok) {
      const expired = [reservationsResult, slotsResult].some(
        (result) => !result.ok && result.status === 401,
      );
      if (expired) router.replace("/login");
      else setStale(true);
      return;
    }
    setStale(false);
    setUpdatedAt(Date.now());
    setToday(todayInParis());
    if (changes.current !== before) return;
    setReservations(reservationsResult.data);
    setSlots(slotsResult.data);
  }, [day, router]);

  useEffect(() => {
    let active = true;
    let running = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function tick() {
      if (running) return;
      clearTimeout(timer);
      // Con la pestaña oculta se detiene; al volver, actualiza enseguida.
      if (document.visibilityState === "hidden") return;
      running = true;
      await refresh();
      running = false;
      if (active) timer = setTimeout(tick, REFRESH_MS);
    }

    void tick();
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
    };
  }, [refresh]);

  async function changeStatus(reservation: DayReservation, status: Status) {
    const { id, name } = reservation;
    setError(null);
    setPendingIds((ids) => [...ids, id]);
    changes.current++;
    const result = await callApi<DayReservation>(
      `/api/reservations/${id}`,
      "PATCH",
      { status },
    );
    changes.current++;
    setPendingIds((ids) => ids.filter((item) => item !== id));
    if (result.ok) {
      setReservations((items) =>
        items.map((item) => (item.id === id ? result.data : item)),
      );
      return;
    }
    if (result.status === 401) {
      router.replace("/login");
      return;
    }
    setError(`No se cambió la reserva de ${name}. ${result.message}`);
    // Quizás otra persona la cambió antes.
    void refresh();
  }

  function handleAction(id: number, action: ReservationAction) {
    const reservation = reservations.find((item) => item.id === id);
    if (!reservation) return;
    if (action === "cancel") {
      setCancelling(reservation);
      setConfirming(true);
    } else {
      void changeStatus(reservation, statusAfter(reservation.status, action));
    }
  }

  const meals = buildMeals(day, reservations, slots);
  const hasNotice = stale || error !== null;
  const closed = !isServiceDay(day) && reservations.length === 0;

  return (
    <>
      {hasNotice && (
        // Se queda a la vista al bajar: los avisos valen para toda la lista.
        <div className="sticky top-16 z-20 -mx-4 grid gap-2 bg-white px-4 py-3 md:-mx-8 md:px-8">
          {stale && (
            <Alert variant="destructive">
              <AlertDescription>
                Sin conexión: los datos pueden estar desactualizados.
                {updatedAt !== null &&
                  ` Última actualización: ${clock.format(updatedAt)}.`}
              </AlertDescription>
            </Alert>
          )}
          {error && (
            <Alert variant="destructive" className="min-h-11">
              <AlertDescription className="pr-10">{error}</AlertDescription>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Cerrar el aviso"
                className="absolute top-0 right-0 size-11"
                onClick={() => setError(null)}
              >
                <X aria-hidden />
              </Button>
            </Alert>
          )}
        </div>
      )}
      <div className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 lg:mt-4 lg:justify-end">
        <p className="text-sm text-ink-soft tabular-nums lg:mr-auto">
          {stale
            ? "Intentando conectar…"
            : updatedAt === null
              ? "Se actualiza sola"
              : `Se actualiza sola. Última vez: ${clock.format(updatedAt)}`}
        </p>
        {!closed && (
          <a
            href="#cena"
            className="flex h-11 items-center rounded-sm font-semibold whitespace-nowrap text-primary underline decoration-2 underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-current lg:hidden"
          >
            Ir a la cena
          </a>
        )}
        {!closed && (
          <a
            href={`/api/reservations/export?date=${day}`}
            download
            className={cn(
              buttonVariants({ variant: "outline", size: "touch" }),
              "max-lg:mb-4",
            )}
          >
            <Download aria-hidden />
            Exportar CSV
          </a>
        )}
        <div className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:border-t max-lg:bg-white max-lg:p-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <PhoneReservationDialog
            day={day}
            today={today}
            onCreated={() => void refresh()}
          />
        </div>
      </div>

      {closed ? (
        <p className="mt-10 max-w-prose text-lg">
          El restaurante cierra los domingos y los lunes. Con las flechas pasas
          al día de atención anterior o al siguiente.
        </p>
      ) : (
        <>
          {day > today && reservations.length > 0 && (
            <p className="mt-2 mb-6 text-sm text-ink-soft lg:mb-0">
              “Llegó” y “No llegó” se activan el día de la reserva.
            </p>
          )}
          <div className="mt-2 grid items-start gap-x-6 gap-y-12 lg:mt-8 lg:grid-cols-2">
            {meals.map(({ title, guests, slots: mealSlots }) => (
              <section
                key={title}
                id={title.toLowerCase()}
                aria-label={title}
                className={cn(
                  "min-w-0",
                  hasNotice ? "scroll-mt-64" : "scroll-mt-20",
                )}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-3xl leading-none font-extrabold text-primary">
                    {title}
                  </h2>
                  <p className="font-medium tabular-nums">
                    {guestsLabel(guests)}
                  </p>
                </div>
                <div className="mt-4 grid gap-3">
                  {mealSlots.map((slot) => (
                    <SlotCard
                      key={slot.time}
                      time={slot.time}
                      reserved={slot.reserved}
                      seats={slot.seats}
                      reservations={slot.reservations.map((item) => ({
                        ...item,
                        actions: allowedActions(item.status),
                        disabledActions: disabledActions(
                          item.status,
                          day,
                          today,
                        ),
                      }))}
                      pendingIds={pendingIds}
                      onAction={handleAction}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent
          finalFocus={() =>
            cancelling &&
            document.getElementById(reservationElementId(cancelling.id))
          }
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Cancelar la reserva de {cancelling?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {cancelling &&
                `${guestsLabel(cancelling.partySize)} a las ${cancelling.time}. Una reserva cancelada no se puede recuperar.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel size="touch">Volver</AlertDialogCancel>
            <AlertDialogAction
              size="touch"
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                setConfirming(false);
                if (cancelling) void changeStatus(cancelling, "cancelled");
              }}
            >
              Cancelar reserva
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
