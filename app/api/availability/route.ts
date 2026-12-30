import type { NextRequest } from "next/server";
import { errorResponse } from "@/lib/api";
import { todayInParis } from "@/lib/dates";
import { parseBookingDate } from "@/lib/reservation-input";
import { listAvailability } from "@/lib/reservations";

/** Pública: solo muestra lugares libres, nunca datos de las reservas. */
export async function GET(request: NextRequest) {
  const date = parseBookingDate(
    request.nextUrl.searchParams.get("date"),
    todayInParis(),
  );
  if (!date.ok) return errorResponse(400, "invalid_data", date.message);
  return Response.json(await listAvailability(date.data));
}
