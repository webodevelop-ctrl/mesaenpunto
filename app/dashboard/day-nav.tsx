"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isValidDay } from "@/lib/dates";
import { adjacentServiceDay, longDayLabel } from "@/lib/day-service";
import { cn } from "@/lib/utils";

const dayHref = (day: string) => `/dashboard?date=${day}`;

/** El día que se ve, y cómo pasar a otro. Las flechas saltan los días cerrados. */
export function DayNav({ day, today }: { day: string; today: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState(day);
  const [shownDay, setShownDay] = useState(day);
  if (shownDay !== day) {
    setShownDay(day);
    setDraft(day);
  }

  function handleChange(value: string) {
    setDraft(value);
    // Al escribir el año, el campo pasa por fechas a medias, como 0002.
    if (isValidDay(value) && value !== day) router.push(dayHref(value));
  }

  const arrow = cn(
    buttonVariants({ variant: "outline", size: "icon" }),
    "size-11 lg:size-9",
  );
  const label = longDayLabel(day);

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <h1 className="font-display text-3xl leading-none font-extrabold text-balance first-letter:uppercase md:text-5xl">
        {day === today ? `Hoy, ${label}` : label}
      </h1>
      <nav aria-label="Cambiar de día" className="flex items-center gap-2">
        <Link
          href={dayHref(adjacentServiceDay(day, -1))}
          prefetch={false}
          aria-label="Día de atención anterior"
          className={arrow}
        >
          <ChevronLeft aria-hidden />
        </Link>
        <Input
          type="date"
          aria-label="Fecha"
          value={draft}
          onChange={(event) => handleChange(event.target.value)}
          className="h-11 flex-1 tabular-nums md:w-44 md:flex-none lg:h-9 lg:w-40"
        />
        <Link
          href={dayHref(adjacentServiceDay(day, 1))}
          prefetch={false}
          aria-label="Día de atención siguiente"
          className={arrow}
        >
          <ChevronRight aria-hidden />
        </Link>
        {day !== today && (
          <Link
            href="/dashboard"
            prefetch={false}
            className={cn(
              buttonVariants({ variant: "outline", size: "touch" }),
            )}
          >
            Hoy
          </Link>
        )}
      </nav>
    </div>
  );
}
