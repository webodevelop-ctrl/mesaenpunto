"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { bookingMonths } from "@/lib/booking-days";
import { callApi } from "@/lib/client-api";
import {
  buildMeals,
  type DayReservation,
  guestsLabel,
  longDayLabel,
  type Meal,
} from "@/lib/day-service";
import type { Slot } from "@/lib/slots";
import { cn } from "@/lib/utils";

type Created = DayReservation & { date: string; reference: string };

const FIELD = "h-11 lg:h-9";

async function loadMeals(day: string) {
  const [reservations, slots] = await Promise.all([
    callApi<DayReservation[]>(`/api/reservations?date=${day}`),
    callApi<Slot[]>("/api/slots"),
  ]);
  if (!reservations.ok) return reservations;
  if (!slots.ok) return slots;
  return {
    ok: true as const,
    data: buildMeals(day, reservations.data, slots.data),
  };
}

export function PhoneReservationDialog({
  day,
  today,
  onCreated,
}: {
  /** El día que se está viendo. */
  day: string;
  today: string;
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setCreated(null);
      }}
    >
      <DialogTrigger
        render={
          <Button
            size="touch"
            className="font-semibold max-lg:h-12 max-lg:w-full"
          />
        }
      >
        <Plus aria-hidden />
        Agregar reserva
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg sm:p-6">
        {created ? (
          <CreatedSummary
            reservation={created}
            otherDay={created.date !== day}
            onLeave={() => setOpen(false)}
          />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Reserva por teléfono</DialogTitle>
              <DialogDescription className="sr-only">
                Personas, día, horario y datos de quien llama.
              </DialogDescription>
            </DialogHeader>
            <ReservationForm
              day={day}
              today={today}
              onCreated={(reservation) => {
                setCreated(reservation);
                onCreated();
              }}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CreatedSummary({
  reservation,
  otherDay,
  onLeave,
}: {
  reservation: Created;
  otherDay: boolean;
  onLeave: () => void;
}) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>Reserva agregada</DialogTitle>
        <DialogDescription
          role="status"
          className="text-base text-ink tabular-nums"
        >
          {reservation.name}, {guestsLabel(reservation.partySize)}, el{" "}
          {longDayLabel(reservation.date)} a las {reservation.time}. Código:{" "}
          <strong className="font-semibold">{reservation.reference}</strong>
        </DialogDescription>
      </DialogHeader>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
        <DialogClose render={<Button size="touch" />}>Listo</DialogClose>
        {otherDay && (
          <Link
            href={`/dashboard?date=${reservation.date}`}
            prefetch={false}
            onClick={onLeave}
            className={cn(
              buttonVariants({ variant: "outline", size: "touch" }),
            )}
          >
            Ver ese día
          </Link>
        )}
      </div>
    </>
  );
}

function ReservationForm({
  day,
  today,
  onCreated,
}: {
  day: string;
  today: string;
  onCreated: (reservation: Created) => void;
}) {
  const router = useRouter();
  const [months] = useState(() => bookingMonths(today));
  const days = months.flatMap((month) => month.days);
  const [date, setDate] = useState(
    days.some(({ value }) => value === day) ? day : days[0].value,
  );
  const [party, setParty] = useState("2");
  const [time, setTime] = useState("");
  const [meals, setMeals] = useState<Meal[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    void loadMeals(date).then((result) => {
      if (!active) return;
      if (result.ok) setMeals(result.data);
      else if (result.status === 401) router.replace("/login");
      else setLoadError(result.message);
    });
    return () => {
      active = false;
    };
  }, [date, attempt, router]);

  function reload(nextDate = date) {
    setMeals(null);
    setLoadError(null);
    setDate(nextDate);
    setAttempt((count) => count + 1);
  }

  const partySize = Math.max(Number(party) || 1, 1);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setPending(true);

    // Los lugares pudieron cambiar mientras se escribía.
    const latest = await loadMeals(date);
    if (latest.ok) {
      setMeals(latest.data);
      const slot = latest.data
        .flatMap((meal) => meal.slots)
        .find((item) => item.time === time);
      if (!slot || slot.free < partySize) {
        setError(
          `Ya no quedan lugares suficientes a las ${time}. Elige otro horario.`,
        );
        setPending(false);
        return;
      }
    }

    const email = String(form.get("email")).trim();
    const result = latest.ok
      ? await callApi<Created>("/api/reservations", "POST", {
          source: "phone",
          date,
          time,
          partySize,
          name: form.get("name"),
          phone: form.get("phone"),
          ...(email && { email }),
        })
      : latest;
    if (result.ok) {
      onCreated(result.data);
      return;
    }
    if (result.status === 401) {
      router.replace("/login");
      return;
    }
    setError(result.message);
    setPending(false);
    if (result.status === 409) reload();
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <div className="grid grid-cols-[6rem_1fr] gap-3">
          <Field>
            <FieldLabel htmlFor="reservation-party">Personas</FieldLabel>
            <Input
              id="reservation-party"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              value={party}
              onChange={(event) => setParty(event.target.value)}
              className={FIELD}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="reservation-date">Día</FieldLabel>
            <select
              id="reservation-date"
              value={date}
              onChange={(event) => reload(event.target.value)}
              className={`${FIELD} rounded-lg border border-input bg-white px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm`}
            >
              {months.map((month) => (
                <optgroup key={month.label} label={month.label}>
                  {month.days.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
        </div>

        {loadError ? (
          <Alert variant="destructive">
            <AlertDescription>
              No pudimos ver los lugares libres. {loadError}
            </AlertDescription>
            <Button
              variant="outline"
              size="touch"
              className="mt-2 w-fit"
              onClick={() => reload()}
            >
              Reintentar
            </Button>
          </Alert>
        ) : (
          <TimeOptions
            meals={meals}
            partySize={partySize}
            time={time}
            onChange={setTime}
          />
        )}

        <Field>
          <FieldLabel htmlFor="reservation-name">Nombre</FieldLabel>
          <Input
            id="reservation-name"
            name="name"
            autoComplete="off"
            maxLength={100}
            required
            className={FIELD}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
          <Field>
            <FieldLabel htmlFor="reservation-phone">Teléfono</FieldLabel>
            <Input
              id="reservation-phone"
              name="phone"
              type="tel"
              autoComplete="off"
              maxLength={30}
              required
              className={FIELD}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="reservation-email">
              Correo (opcional)
            </FieldLabel>
            <Input
              id="reservation-email"
              name="email"
              type="email"
              autoComplete="off"
              maxLength={254}
              className={FIELD}
            />
          </Field>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Button
          type="submit"
          size="touch"
          className="font-semibold max-lg:h-12"
          disabled={pending || meals === null}
        >
          {pending ? "Agregando…" : "Agregar reserva"}
        </Button>
      </FieldGroup>
    </form>
  );
}

function TimeOptions({
  meals,
  partySize,
  time,
  onChange,
}: {
  meals: Meal[] | null;
  partySize: number;
  time: string;
  onChange: (time: string) => void;
}) {
  if (!meals) {
    return (
      <div role="status">
        <span className="sr-only">Buscando lugares libres…</span>
        <div className="h-50 animate-pulse rounded-lg bg-mist motion-reduce:animate-none" />
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      {meals.map((meal) => (
        <fieldset key={meal.title} className="min-w-0">
          <legend className="mb-2 text-sm font-medium">{meal.title}</legend>
          <div className="grid grid-cols-4 gap-2">
            {meal.slots.map((slot) => {
              const enough = slot.free >= partySize;
              return (
                <label
                  key={slot.time}
                  className="relative flex h-14 cursor-pointer flex-col items-center justify-center rounded-lg border border-input tabular-nums transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-white has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:border-transparent has-disabled:bg-mist has-disabled:text-ink-soft"
                >
                  <input
                    type="radio"
                    name="time"
                    value={slot.time}
                    required
                    disabled={!enough}
                    checked={enough && time === slot.time}
                    onChange={() => onChange(slot.time)}
                    className="absolute inset-0 cursor-[inherit] opacity-0"
                  />
                  <span className="text-base leading-tight font-semibold">
                    {slot.time}
                  </span>
                  <span className="text-xs">
                    {slot.seats === 0
                      ? "Cerrado"
                      : slot.free === 0
                        ? "Lleno"
                        : `${slot.free} ${slot.free === 1 ? "libre" : "libres"}`}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
