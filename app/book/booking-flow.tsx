"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  BookingField,
  BookingInput,
  DayOptions,
  PartyOptions,
} from "@/components/home/booking-field";
import type { BookingMonth } from "@/lib/booking-days";
import { callApi } from "@/lib/client-api";
import { guestsLabel, longDayLabel } from "@/lib/day-service";
import { MAX_ONLINE_PARTY } from "@/lib/reservation-input";
import { RESTAURANT_PHONE, RESTAURANT_PHONE_LINK } from "@/lib/restaurant";
import { DINNER_TIMES, LUNCH_TIMES } from "@/lib/schedule";
import { PublicHeader } from "@/components/public-header";
import {
  BookingConfirmation,
  type ConfirmedReservation,
} from "./booking-confirmation";

type Availability = { time: string; free: number }[];
type Choice = { date: string; partySize: number; time: string };

const MEALS = [
  { title: "Almuerzo", times: LUNCH_TIMES },
  { title: "Cena", times: DINNER_TIMES },
];

const link =
  "rounded-sm font-semibold text-primary underline decoration-2 underline-offset-[0.3em] outline-none hover:decoration-4 focus-visible:ring-3 focus-visible:ring-primary";

function PhoneLink() {
  return (
    <a
      href={RESTAURANT_PHONE_LINK}
      className={`${link} whitespace-nowrap tabular-nums`}
    >
      {RESTAURANT_PHONE}
    </a>
  );
}

export function BookingFlow({
  months,
  initial,
}: {
  months: BookingMonth[];
  initial: Choice;
}) {
  const [confirmed, setConfirmed] = useState<ConfirmedReservation | null>(null);
  if (confirmed) return <BookingConfirmation reservation={confirmed} />;

  return (
    <div className="min-h-svh bg-white text-ink">
      <PublicHeader />
      <main className="px-4 pt-6 pb-16 md:px-8 md:pt-8 md:pb-24">
        <h1 className="font-display text-5xl leading-[0.95] font-extrabold text-balance md:text-8xl">
          Reserva tu mesa
        </h1>
        <noscript>
          <p className="mt-6 text-lg">
            Esta página necesita JavaScript. También puedes reservar por
            teléfono: {RESTAURANT_PHONE}.
          </p>
        </noscript>
        <ReservationForm
          months={months}
          initial={initial}
          onConfirmed={setConfirmed}
        />
      </main>
    </div>
  );
}

function ReservationForm({
  months,
  initial,
  onConfirmed,
}: {
  months: BookingMonth[];
  initial: Choice;
  onConfirmed: (reservation: ConfirmedReservation) => void;
}) {
  const [{ date, partySize, time }, setChoice] = useState(initial);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  /** El horario se llenó al confirmar. */
  const [slotError, setSlotError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const slotErrorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let active = true;
    void callApi<Availability>(`/api/availability?date=${date}`).then(
      (result) => {
        if (!active) return;
        if (result.ok) setAvailability(result.data);
        else setLoadError(result.message);
      },
    );
    return () => {
      active = false;
    };
  }, [date, attempt]);

  // El mensaje queda junto a los horarios, que pueden estar fuera de la vista.
  useEffect(() => {
    if (slotError) slotErrorRef.current?.focus();
  }, [slotError]);

  function reload() {
    setAvailability(null);
    setLoadError(null);
    setAttempt((count) => count + 1);
  }

  const chosenFree = availability?.find((slot) => slot.time === time)?.free;
  const chosenIsFull = chosenFree !== undefined && chosenFree < partySize;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setError(null);
    setSlotError(null);
    setPending(true);

    const result = await callApi<ConfirmedReservation>(
      "/api/reservations",
      "POST",
      {
        date,
        time,
        partySize,
        name: form.get("name"),
        email: form.get("email"),
        phone: form.get("phone"),
      },
    );
    if (result.ok) {
      onConfirmed(result.data);
      return;
    }
    setPending(false);
    if (result.status === 409) {
      setSlotError(result.message);
      setChoice((choice) => ({ ...choice, time: "" }));
      reload();
    } else if (result.status === 0) {
      // Sin respuesta, la reserva pudo quedar guardada: repetir la duplicaría.
      setError(
        `Se cortó la conexión y no sabemos si la reserva quedó guardada. Antes de intentarlo de nuevo, llámanos al ${RESTAURANT_PHONE}.`,
      );
    } else {
      setError(result.message);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Reservar una mesa"
      className="mt-10 grid gap-12 md:mt-14 md:grid-cols-12 md:gap-6"
    >
      <div className="md:col-span-7">
        <div className="grid grid-cols-[1.25fr_1fr] gap-2">
          <BookingField
            label="Día"
            value={date}
            disabled={pending}
            onChange={(event) => {
              setChoice({ date: event.target.value, partySize, time });
              setSlotError(null);
              reload();
            }}
          >
            <DayOptions months={months} />
          </BookingField>
          <BookingField
            label="Personas"
            value={partySize}
            disabled={pending}
            onChange={(event) => {
              setChoice({ date, partySize: Number(event.target.value), time });
              setSlotError(null);
            }}
          >
            <PartyOptions />
          </BookingField>
        </div>
        <p className="mt-3 text-ink-soft">
          ¿Son más de {MAX_ONLINE_PARTY}? Llama al <PhoneLink />
        </p>

        {slotError ? (
          <p
            ref={slotErrorRef}
            role="alert"
            tabIndex={-1}
            className="mt-8 scroll-mt-8 text-lg font-semibold text-destructive outline-none"
          >
            {slotError}
          </p>
        ) : (
          chosenIsFull && (
            <p role="status" className="mt-8 text-lg font-semibold">
              A las {time} no hay lugar para {guestsLabel(partySize)}. Elige
              otro horario.
            </p>
          )
        )}

        {loadError ? (
          <div role="alert" className="mt-8 text-lg">
            <p className="font-semibold text-destructive">
              No pudimos ver los lugares libres. {loadError}
            </p>
            <button
              type="button"
              onClick={reload}
              className={`${link} mt-2 cursor-pointer py-2`}
            >
              Reintentar
            </button>
          </div>
        ) : (
          <TimeOptions
            availability={availability}
            partySize={partySize}
            time={time}
            disabled={pending}
            onChange={(next) => {
              setChoice({ date, partySize, time: next });
              setSlotError(null);
            }}
          />
        )}
      </div>

      <div className="md:col-span-4 md:col-start-9">
        <fieldset disabled={pending} className="grid min-w-0 gap-2">
          <legend className="mb-4 font-display text-4xl leading-none font-extrabold text-primary">
            Tus datos
          </legend>
          <BookingInput
            label="Nombre"
            name="name"
            autoComplete="name"
            maxLength={100}
            required
          />
          <BookingInput
            label="Correo"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
          />
          <BookingInput
            label="Teléfono"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            required
          />
        </fieldset>
        <p className="mt-3 text-sm text-ink-soft">
          Usamos tus datos solo para gestionar esta reserva.
        </p>
        <p className="mt-8 text-lg font-semibold tabular-nums">
          {guestsLabel(partySize)}, {longDayLabel(date)}
          {time && !chosenIsFull && `, ${time}`}
        </p>
        {error && (
          <p role="alert" className="mt-3 font-semibold text-destructive">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending || !availability}
          className="mt-4 h-16 w-full cursor-pointer rounded-lg bg-primary px-8 text-lg font-semibold text-white transition-colors duration-200 outline-none hover:bg-primary-deep focus-visible:ring-3 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-default disabled:bg-mist disabled:text-ink-soft"
        >
          {pending ? "Confirmando…" : "Confirmar reserva"}
        </button>
      </div>
    </form>
  );
}

function freeLabel(free: number, partySize: number) {
  if (free === 0) return "Lleno";
  if (free < partySize) return free === 1 ? "Queda 1" : `Quedan ${free}`;
  return free === 1 ? "1 libre" : `${free} libres`;
}

function TimeOptions({
  availability,
  partySize,
  time,
  disabled,
  onChange,
}: {
  availability: Availability | null;
  partySize: number;
  time: string;
  disabled: boolean;
  onChange: (time: string) => void;
}) {
  return (
    <div className="mt-8 grid gap-8" aria-busy={!availability}>
      {!availability && (
        <p role="status" className="sr-only">
          Buscando lugares libres…
        </p>
      )}
      {MEALS.map((meal) => (
        <fieldset key={meal.title} disabled={disabled} className="min-w-0">
          <legend className="mb-3 text-xl font-semibold">{meal.title}</legend>
          <div className="grid grid-cols-4 gap-2">
            {meal.times.map((option) => {
              // Mientras carga, la casilla ya ocupa su lugar.
              if (!availability) {
                return (
                  <div
                    key={option}
                    className="h-20 animate-pulse rounded-lg bg-mist motion-reduce:animate-none"
                  />
                );
              }
              const free =
                availability.find((slot) => slot.time === option)?.free ?? 0;
              const enough = free >= partySize;
              return (
                <label
                  key={option}
                  className="relative flex h-20 cursor-pointer flex-col items-center justify-center rounded-lg bg-mist tabular-nums transition-colors hover:bg-mist-strong has-checked:bg-primary has-checked:text-white has-focus-visible:ring-3 has-focus-visible:ring-primary has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-white data-full:cursor-not-allowed data-full:bg-transparent data-full:text-ink-soft"
                  data-full={enough ? undefined : ""}
                >
                  <input
                    type="radio"
                    name="time"
                    value={option}
                    required
                    disabled={!enough}
                    checked={enough && time === option}
                    onChange={() => onChange(option)}
                    className="absolute inset-0 cursor-[inherit] opacity-0"
                  />
                  <span
                    className={`font-display text-2xl leading-tight font-extrabold md:text-3xl ${enough ? "" : "line-through decoration-2"}`}
                  >
                    {option}
                  </span>
                  <span className="text-sm">{freeLabel(free, partySize)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
