import type { NextRequest } from "next/server";
import { errorResponse, readJson, unauthorized } from "@/lib/api";
import { getSessionUser } from "@/lib/session";
import { parseNewSlot, parseSeatsChanges } from "@/lib/slot-input";
import { createSlot, listSlots, updateManySeats } from "@/lib/slots";

export async function GET(request: NextRequest) {
  if (!(await getSessionUser(request))) return unauthorized();
  return Response.json(await listSlots());
}

export async function POST(request: NextRequest) {
  if (!(await getSessionUser(request))) return unauthorized();
  const input = parseNewSlot(await readJson(request));
  if (!input.ok) return errorResponse(400, "invalid_data", input.message);

  const slot = await createSlot(input.data);
  if (!slot) {
    return errorResponse(409, "slot_exists", "Ese horario ya existe.");
  }
  return Response.json(slot, {
    status: 201,
    headers: { Location: `/api/slots/${slot.id}` },
  });
}

/** Cambia varios cupos a la vez, todos o ninguno. */
export async function PUT(request: NextRequest) {
  if (!(await getSessionUser(request))) return unauthorized();
  const input = parseSeatsChanges(await readJson(request));
  if (!input.ok) return errorResponse(400, "invalid_data", input.message);

  if (!(await updateManySeats(input.data))) {
    return errorResponse(
      404,
      "not_found",
      "Uno de los horarios no existe. No se cambió ningún cupo.",
    );
  }
  return Response.json(await listSlots());
}
