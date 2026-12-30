import { after, type NextRequest } from "next/server";
import { errorResponse, parseId, readJson, unauthorized } from "@/lib/api";
import { todayInParis } from "@/lib/dates";
import { sendCancellation } from "@/lib/mailer";
import { parseStatus } from "@/lib/reservation-input";
import {
  deleteReservation,
  findReservation,
  updateStatus,
} from "@/lib/reservations";
import { getSessionUser } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

const invalidId = () =>
  errorResponse(400, "invalid_data", "El identificador no es válido.");
const notFound = () =>
  errorResponse(404, "not_found", "No encontramos esa reserva.");

export async function GET(request: NextRequest, { params }: Context) {
  if (!(await getSessionUser(request))) return unauthorized();
  const id = parseId((await params).id);
  if (id === null) return invalidId();

  const reservation = await findReservation(id);
  return reservation ? Response.json(reservation) : notFound();
}

/** Solo cambia el estado: una reserva no se modifica, se cancela y se rehace. */
export async function PATCH(request: NextRequest, { params }: Context) {
  if (!(await getSessionUser(request))) return unauthorized();
  const id = parseId((await params).id);
  if (id === null) return invalidId();
  const input = parseStatus(await readJson(request));
  if (!input.ok) return errorResponse(400, "invalid_data", input.message);

  const result = await updateStatus(id, input.data, todayInParis());
  if (result === "not_found") return notFound();
  if (result === "not_allowed") {
    return errorResponse(
      409,
      "status_not_allowed",
      "La reserva no puede pasar a ese estado.",
    );
  }
  if (result.status === "cancelled") after(() => sendCancellation(result));
  return Response.json(result);
}

export async function DELETE(request: NextRequest, { params }: Context) {
  if (!(await getSessionUser(request))) return unauthorized();
  const id = parseId((await params).id);
  if (id === null) return invalidId();

  return (await deleteReservation(id))
    ? new Response(null, { status: 204 })
    : notFound();
}
