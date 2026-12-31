import { after, type NextRequest } from "next/server";
import { errorResponse, readJson, unauthorized } from "@/lib/api";
import { isValidDay, todayInParis } from "@/lib/dates";
import { sendConfirmation } from "@/lib/mailer";
import { clientIp, createRateLimiter, tooManyRequests } from "@/lib/rate-limit";
import { parseNewReservation } from "@/lib/reservation-input";
import {
  createReservation,
  listReservations,
  MAX_FUTURE_PER_EMAIL,
} from "@/lib/reservations";
import { RESTAURANT_PHONE } from "@/lib/restaurant";
import { getSessionUser } from "@/lib/session";

// Reservas en línea por dirección IP. Las del personal no tienen límite.
const bookingLimiter = createRateLimiter(10, 60 * 60_000);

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
  return Response.json(await listReservations(date));
}

/** Pública, salvo las reservas por teléfono, que solo registra el personal. */
export async function POST(request: NextRequest) {
  const body = await readJson(request);
  const isByPhone =
    (body as { source?: unknown } | null | undefined)?.source === "phone";
  if (isByPhone && !(await getSessionUser(request))) return unauthorized();

  const today = todayInParis();
  const input = parseNewReservation(body, today);
  if (!input.ok) return errorResponse(400, "invalid_data", input.message);

  const attempt = isByPhone ? null : bookingLimiter.take(clientIp(request));
  if (attempt && !attempt.ok) {
    return tooManyRequests(
      attempt.retryAfter,
      `Se hicieron demasiadas reservas desde esta conexión. Inténtalo más tarde o llámanos al ${RESTAURANT_PHONE}.`,
    );
  }

  let created: Awaited<ReturnType<typeof createReservation>> | undefined;
  try {
    created = await createReservation(input.data, today);
  } finally {
    // Solo cuentan las reservas guardadas.
    if (typeof created !== "object") attempt?.release();
  }
  if (created === "too_many_for_email") {
    return errorResponse(
      429,
      "too_many_reservations",
      `Este correo ya tiene ${MAX_FUTURE_PER_EMAIL} reservas próximas. Cancela una o llámanos al ${RESTAURANT_PHONE}.`,
    );
  }
  if (created === "no_seats") {
    return errorResponse(
      409,
      "no_seats",
      `No quedan lugares suficientes a las ${input.data.time}. Elige otro horario.`,
    );
  }
  const { reservation, cancelToken } = created;
  // Después de responder: un servidor de correo lento no frena la reserva.
  if (cancelToken) after(() => sendConfirmation(reservation, cancelToken));
  return Response.json(reservation, {
    status: 201,
    headers: { Location: `/api/reservations/${reservation.id}` },
  });
}
