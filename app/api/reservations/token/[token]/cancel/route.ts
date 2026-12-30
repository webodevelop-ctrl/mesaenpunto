import { errorResponse } from "@/lib/api";
import { todayInParis } from "@/lib/dates";
import { cancelByToken } from "@/lib/reservations";
import { isCancelToken, toTokenReservation } from "@/lib/token-reservation";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const today = todayInParis();
  const result = isCancelToken(token)
    ? await cancelByToken(token, today)
    : "not_found";
  if (result === "not_found") {
    return errorResponse(404, "not_found", "El enlace no es válido.");
  }
  if (result === "not_allowed") {
    return errorResponse(
      409,
      "status_not_allowed",
      "Esta reserva ya no se puede cancelar.",
    );
  }
  return Response.json(toTokenReservation(result, today));
}
