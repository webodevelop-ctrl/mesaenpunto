import { after, type NextRequest } from "next/server";
import { errorResponse, readJson, unauthorized } from "@/lib/api";
import { isValidDay, todayInParis } from "@/lib/dates";
import { sendConfirmation } from "@/lib/mailer";
import { parseNewReservation } from "@/lib/reservation-input";
import { createReservation, listReservations } from "@/lib/reservations";
import { getSessionUser } from "@/lib/session";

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

  const input = parseNewReservation(body, todayInParis());
  if (!input.ok) return errorResponse(400, "invalid_data", input.message);

  const created = await createReservation(input.data);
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
