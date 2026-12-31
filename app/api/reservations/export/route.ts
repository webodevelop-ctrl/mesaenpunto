import type { NextRequest } from "next/server";
import { errorResponse, unauthorized } from "@/lib/api";
import { isValidDay } from "@/lib/dates";
import { listReservations } from "@/lib/reservations";
import { reservationsToCsv } from "@/lib/reservations-csv";
import { getSessionUser } from "@/lib/session";

/** Sin las canceladas: el archivo no lleva el estado y parecerían vigentes. */
export async function GET(request: NextRequest) {
  if (!(await getSessionUser(request))) return unauthorized();
  const date = request.nextUrl.searchParams.get("date");
  if (!isValidDay(date)) {
    return errorResponse(
      400,
      "invalid_data",
      "Indica una fecha válida, con el formato AAAA-MM-DD.",
    );
  }
  const reservations = (await listReservations(date)).filter(
    ({ status }) => status !== "cancelled",
  );
  return new Response(reservationsToCsv(reservations), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="reservas-${date}.csv"`,
      // Son datos personales: que no queden en ninguna caché.
      "Cache-Control": "no-store",
    },
  });
}
