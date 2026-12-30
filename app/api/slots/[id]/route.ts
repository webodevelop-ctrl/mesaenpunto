import type { NextRequest } from "next/server";
import { errorResponse, parseId, readJson, unauthorized } from "@/lib/api";
import { getSessionUser } from "@/lib/session";
import { parseSeats } from "@/lib/slot-input";
import { deleteSlot, findSlot, updateSeats } from "@/lib/slots";

type Context = { params: Promise<{ id: string }> };

const invalidId = () =>
  errorResponse(400, "invalid_data", "El identificador no es válido.");
const notFound = () =>
  errorResponse(404, "not_found", "No encontramos ese horario.");

export async function GET(request: NextRequest, { params }: Context) {
  if (!(await getSessionUser(request))) return unauthorized();
  const id = parseId((await params).id);
  if (id === null) return invalidId();

  const slot = await findSlot(id);
  return slot ? Response.json(slot) : notFound();
}

export async function PATCH(request: NextRequest, { params }: Context) {
  if (!(await getSessionUser(request))) return unauthorized();
  const id = parseId((await params).id);
  if (id === null) return invalidId();
  const input = parseSeats(await readJson(request));
  if (!input.ok) return errorResponse(400, "invalid_data", input.message);

  const slot = await updateSeats(id, input.data);
  return slot ? Response.json(slot) : notFound();
}

export async function DELETE(request: NextRequest, { params }: Context) {
  if (!(await getSessionUser(request))) return unauthorized();
  const id = parseId((await params).id);
  if (id === null) return invalidId();

  return (await deleteSlot(id))
    ? new Response(null, { status: 204 })
    : notFound();
}
