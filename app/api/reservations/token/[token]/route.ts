import { errorResponse } from "@/lib/api";
import { todayInParis } from "@/lib/dates";
import { findReservationByToken } from "@/lib/reservations";
import { isCancelToken, toTokenReservation } from "@/lib/token-reservation";

/** El token es el permiso. Leer no cancela: hay programas que abren enlaces. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const reservation = isCancelToken(token)
    ? await findReservationByToken(token)
    : undefined;
  if (!reservation) {
    return errorResponse(404, "not_found", "El enlace no es válido.");
  }
  return Response.json(toTokenReservation(reservation, todayInParis()), {
    headers: { "Cache-Control": "no-store" },
  });
}
