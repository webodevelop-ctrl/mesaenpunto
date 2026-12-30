"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { callApi } from "@/lib/client-api";
import { DINNER_TIMES, LUNCH_TIMES, WEEKDAYS } from "@/lib/schedule";
import type { Slot } from "@/lib/slots";
import { cn } from "@/lib/utils";

const DAY_NAMES: Record<number, string> = {
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
  6: "Sábado",
};

const MEALS = [
  { title: "Almuerzo", times: LUNCH_TIMES },
  { title: "Cena", times: DINNER_TIMES },
];

const isValid = (value: string) => /^\d{1,4}$/.test(value.trim());

// Sobrevive al botón Atrás del navegador, que no se puede interceptar: al volver
// a la página, lo escrito sigue ahí.
let keptDrafts: Record<number, string> = {};

export function forgetDrafts() {
  keptDrafts = {};
}

export function SlotsForm({ initialSlots }: { initialSlots: Slot[] }) {
  const router = useRouter();
  const [slots, setSlots] = useState(initialSlots);
  /** Solo lo escrito que difiere de lo guardado, por id. */
  const [drafts, setDrafts] = useState(keptDrafts);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  const changed = Object.keys(drafts).length;
  const hasInvalid = Object.values(drafts).some((value) => !isValid(value));

  useEffect(() => {
    keptDrafts = drafts;
  }, [drafts]);

  useEffect(() => {
    if (changed === 0) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    // Los enlaces y "Cerrar sesión" no recargan la página: `beforeunload` no los
    // ve.
    const confirmLeave = (event: MouseEvent) => {
      if (!(event.target as Element).closest("a[href], [data-leaves-page]"))
        return;
      if (window.confirm("Hay cupos sin guardar. ¿Salir y perderlos?")) {
        setDrafts({});
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", confirmLeave, { capture: true });
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", confirmLeave, { capture: true });
    };
  }, [changed]);

  function handleChange(slot: Slot, value: string) {
    setSaved(false);
    setError(null);
    setDrafts((current) => {
      const next = { ...current, [slot.id]: value };
      if (isValid(value) && Number(value) === slot.seats) delete next[slot.id];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (changed === 0 || pending) return;
    if (hasInvalid) {
      const input = event.currentTarget.querySelector<HTMLInputElement>(
        "input[aria-invalid=true]",
      );
      input?.focus();
      setError(
        `${input?.getAttribute("aria-label")}: el cupo debe ser un número entero, de 0 a 9999.`,
      );
      return;
    }
    setError(null);
    setPending(true);
    const result = await callApi<Slot[]>(
      "/api/slots",
      "PUT",
      Object.entries(drafts).map(([id, value]) => ({
        id: Number(id),
        seats: Number(value),
      })),
    );
    setPending(false);
    if (result.ok) {
      setSlots(result.data);
      setDrafts({});
      setSaved(true);
    } else if (result.status === 401) {
      router.replace("/login");
    } else {
      setError(result.message);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 lg:max-w-4xl">
      <table className="-mx-1.5 w-[calc(100%+0.75rem)] table-fixed border-separate border-spacing-x-1.5 border-spacing-y-1.5 md:-mx-3 md:w-[calc(100%+1.5rem)] md:border-spacing-x-3">
        <caption className="sr-only">Cupo de cada día y horario</caption>
        <thead>
          <tr>
            <th scope="col" className="w-12 md:w-24">
              <span className="sr-only">Horario</span>
            </th>
            {WEEKDAYS.map((weekday) => (
              <th
                key={weekday}
                scope="col"
                abbr={DAY_NAMES[weekday]}
                className="pb-1 text-center text-sm font-semibold md:text-base"
              >
                <span className="md:hidden" aria-hidden>
                  {DAY_NAMES[weekday].slice(0, 3)}
                </span>
                <span className="max-md:sr-only">{DAY_NAMES[weekday]}</span>
              </th>
            ))}
          </tr>
        </thead>
        {MEALS.map(({ title, times }, index) => (
          <tbody key={title}>
            <tr>
              <th
                scope="rowgroup"
                colSpan={WEEKDAYS.length + 1}
                className={cn(
                  "pb-1 text-left font-display text-2xl leading-none font-extrabold text-primary",
                  index > 0 && "pt-6",
                )}
              >
                {title}
              </th>
            </tr>
            {times.map((time) => (
              <tr key={time}>
                <th
                  scope="row"
                  className="text-left font-semibold tabular-nums"
                >
                  {time}
                </th>
                {WEEKDAYS.map((weekday) => {
                  const slot = slots.find(
                    (item) => item.weekday === weekday && item.time === time,
                  );
                  if (!slot) {
                    return (
                      <td key={weekday} className="text-center text-ink-soft">
                        <span aria-hidden>–</span>
                        <span className="sr-only">Sin horario</span>
                      </td>
                    );
                  }
                  const draft = drafts[slot.id];
                  return (
                    <td key={weekday}>
                      <Input
                        inputMode="numeric"
                        maxLength={4}
                        autoComplete="off"
                        aria-label={`${DAY_NAMES[weekday]}, ${time}`}
                        aria-invalid={draft !== undefined && !isValid(draft)}
                        disabled={pending}
                        value={draft ?? String(slot.seats)}
                        onFocus={(event) => event.target.select()}
                        onChange={(event) =>
                          handleChange(slot, event.target.value)
                        }
                        className={cn(
                          "h-11 scroll-mt-20 scroll-mb-48 px-1 text-center tabular-nums md:text-base",
                          draft !== undefined &&
                            "border-primary bg-primary/10 font-semibold",
                        )}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        ))}
      </table>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-8">
        {error && (
          <Alert variant="destructive" className="mb-3 lg:max-w-4xl">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex items-center gap-2 lg:max-w-4xl">
          <p
            role="status"
            className="mr-auto text-sm whitespace-nowrap tabular-nums"
          >
            {changed > 0
              ? `${changed} sin guardar`
              : saved
                ? "Cupos guardados"
                : "Sin cambios"}
          </p>
          {changed > 0 && (
            <Button
              variant="ghost"
              size="touch"
              disabled={pending}
              onClick={() => {
                setDrafts({});
                setError(null);
              }}
            >
              Descartar
            </Button>
          )}
          <Button
            type="submit"
            size="touch"
            className="font-semibold"
            disabled={changed === 0 || pending}
          >
            {pending ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </div>
    </form>
  );
}
