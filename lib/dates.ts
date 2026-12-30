// Un día es siempre un texto `YYYY-MM-DD` de París. Los cálculos usan UTC solo
// como calendario: ahí todos los días duran 24 horas.

const parisDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" });

export function todayInParis(now = new Date()): string {
  return parisDay.format(now);
}

const parisTime = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Paris",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Hora de París, `HH:MM`: se compara bien como texto con un horario. */
export function timeInParis(now = new Date()): string {
  return parisTime.format(now);
}

export function isValidDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  // El 30 de febrero no es válido: `Date` lo pasaría a marzo.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** Día de la semana ISO: 1 es lunes y 7 es domingo. */
export function isoWeekday(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay() || 7;
}
