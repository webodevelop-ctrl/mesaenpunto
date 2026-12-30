"use client";

import { useSyncExternalStore } from "react";
import { BOOKING_FORM_ID } from "./reserve-button";

export type BookingChoice = {
  date: string;
  day: string;
  party: string;
  time: string;
};

function bookingSelect(name: string): HTMLSelectElement | null {
  const form = document.getElementById(BOOKING_FORM_ID);
  const field =
    form instanceof HTMLFormElement ? form.elements.namedItem(name) : null;
  return field instanceof HTMLSelectElement ? field : null;
}

const selectedText = (field: HTMLSelectElement) =>
  field.selectedOptions[0]?.text ?? "";

// La barra es la única fuente: los `select` guardan lo elegido, también cuando
// el navegador lo restaura al volver con "Atrás".
function readChoice(): string | null {
  const date = bookingSelect("date");
  const party = bookingSelect("party");
  const time = bookingSelect("time");
  if (!date || !party || !time) return null;
  return JSON.stringify({
    date: date.value,
    day: selectedText(date),
    party: selectedText(party),
    time: selectedText(time),
  } satisfies BookingChoice);
}

function subscribe(onChange: () => void) {
  document.addEventListener("change", onChange);
  window.addEventListener("pageshow", onChange);
  return () => {
    document.removeEventListener("change", onChange);
    window.removeEventListener("pageshow", onChange);
  };
}

/** Lo elegido en la barra de reserva; `null` sin JavaScript. */
export function useBookingChoice(): BookingChoice | null {
  const choice = useSyncExternalStore(subscribe, readChoice, () => null);
  return choice === null ? null : (JSON.parse(choice) as BookingChoice);
}

export function chooseDay(date: string) {
  const field = bookingSelect("date");
  if (!field) return;
  field.value = date;
  field.dispatchEvent(new Event("change", { bubbles: true }));
}
