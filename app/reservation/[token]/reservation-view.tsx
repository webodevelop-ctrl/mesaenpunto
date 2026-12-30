"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PublicHeader } from "@/components/public-header";
import { ReservationDetails } from "@/components/reservation-details";
import { callApi } from "@/lib/client-api";
import { RESTAURANT_PHONE, RESTAURANT_PHONE_LINK } from "@/lib/restaurant";
import type { TokenReservation } from "@/lib/token-reservation";

const link =
  "rounded-sm font-semibold text-primary underline decoration-2 underline-offset-[0.3em] outline-none hover:decoration-4 focus-visible:ring-3 focus-visible:ring-primary";
const button =
  "h-16 w-full cursor-pointer rounded-lg px-8 text-lg font-semibold transition-colors duration-200 outline-none focus-visible:ring-3 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-default disabled:bg-mist disabled:text-ink-soft";

const TITLES: Record<TokenReservation["state"], string> = {
  active: "Tu reserva",
  cancelled: "Tu reserva está cancelada.",
  past: "Esta reserva ya pasó.",
  closed: "Tu reserva",
};

type Loaded =
  | { kind: "loading" }
  | { kind: "invalid" }
  | { kind: "error"; message: string }
  | { kind: "ready"; reservation: TokenReservation };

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

export function ReservationView({ token }: { token: string }) {
  const path = `/api/reservations/token/${encodeURIComponent(token)}`;
  const [loaded, setLoaded] = useState<Loaded>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const question = useRef<HTMLParagraphElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    void callApi<TokenReservation>(path).then((result) => {
      if (!active) return;
      if (result.ok) setLoaded({ kind: "ready", reservation: result.data });
      else if (result.status === 404) setLoaded({ kind: "invalid" });
      else setLoaded({ kind: "error", message: result.message });
    });
    return () => {
      active = false;
    };
  }, [path, attempt]);

  // El botón se reemplaza por la pregunta: el foco va con ella.
  useEffect(() => {
    if (asking) question.current?.focus();
  }, [asking]);

  async function cancel() {
    setError(null);
    setPending(true);
    const result = await callApi<TokenReservation>(`${path}/cancel`, "POST");
    setPending(false);
    if (result.ok) {
      setAsking(false);
      setLoaded({ kind: "ready", reservation: result.data });
      title.current?.focus();
    } else if (result.status === 409 || result.status === 404) {
      // Cambió mientras la página estaba abierta: muestra cómo quedó.
      setAsking(false);
      setError(result.message);
      setAttempt((count) => count + 1);
    } else {
      setError(result.message);
    }
  }

  const heading =
    loaded.kind === "ready"
      ? TITLES[loaded.reservation.state]
      : loaded.kind === "invalid"
        ? "Este enlace no es válido."
        : "Tu reserva";

  return (
    <div className="min-h-svh bg-white text-ink">
      <PublicHeader />
      <main className="px-4 pt-6 pb-16 md:px-8 md:pt-8 md:pb-24">
        <h1
          ref={title}
          tabIndex={-1}
          className="max-w-[16ch] font-display text-5xl leading-[0.95] font-extrabold text-balance outline-none md:text-8xl"
        >
          {heading}
        </h1>

        {loaded.kind === "loading" && (
          <p role="status" className="mt-10 text-lg">
            Buscando tu reserva…
          </p>
        )}

        {loaded.kind === "invalid" && (
          <p className="mt-8 max-w-[60ch] text-lg">
            Revisa que esté completo, tal como llegó en el correo. Si sigue sin
            funcionar, llámanos al <PhoneLink />.
          </p>
        )}

        {loaded.kind === "error" && (
          <div role="alert" className="mt-8 text-lg">
            <p className="font-semibold text-destructive">{loaded.message}</p>
            <button
              type="button"
              onClick={() => {
                setLoaded({ kind: "loading" });
                setAttempt((count) => count + 1);
              }}
              className={`${link} mt-2 cursor-pointer py-2`}
            >
              Reintentar
            </button>
          </div>
        )}

        {loaded.kind === "ready" && (
          <div className="mt-14 grid gap-14 md:grid-cols-12 md:gap-6">
            <ReservationDetails
              reservation={loaded.reservation}
              className="md:col-span-7"
            />
            <div className="text-lg md:col-span-4 md:col-start-9">
              {error && (
                <p role="alert" className="mb-6 font-semibold text-destructive">
                  {error}
                </p>
              )}

              {loaded.reservation.state === "active" &&
                (asking ? (
                  <div className="grid gap-2">
                    <p
                      ref={question}
                      tabIndex={-1}
                      className="mb-4 font-semibold outline-none"
                    >
                      ¿Cancelar esta reserva? No se puede recuperar.
                    </p>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={cancel}
                      className={`${button} bg-primary text-white hover:bg-primary-deep`}
                    >
                      {pending ? "Cancelando…" : "Sí, cancelar"}
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        setAsking(false);
                        setError(null);
                        // El botón vuelve en el próximo render.
                        requestAnimationFrame(() =>
                          cancelButton.current?.focus(),
                        );
                      }}
                      className={`${button} bg-mist hover:bg-mist-strong`}
                    >
                      Conservar la reserva
                    </button>
                  </div>
                ) : (
                  <button
                    ref={cancelButton}
                    type="button"
                    onClick={() => setAsking(true)}
                    className={`${button} bg-primary text-white hover:bg-primary-deep`}
                  >
                    Cancelar reserva
                  </button>
                ))}

              {loaded.reservation.state === "cancelled" && (
                <p className="mb-6">
                  <Link href="/book" className={link}>
                    Reservar otra mesa
                  </Link>
                </p>
              )}
              <p
                className={
                  loaded.reservation.state === "active" ? "mt-6" : undefined
                }
              >
                {loaded.reservation.state === "active"
                  ? "Para cambiar algo, cancela y reserva de nuevo, o llámanos al "
                  : "¿Tienes dudas? Llámanos al "}
                <PhoneLink />.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
