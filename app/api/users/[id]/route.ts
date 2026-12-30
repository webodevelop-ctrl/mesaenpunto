import type { NextRequest } from "next/server";
import { errorResponse, parseId, readJson, unauthorized } from "@/lib/api";
import { getSessionUser } from "@/lib/session";
import { parseUserChanges } from "@/lib/user-input";
import { deleteUser, EmailTakenError, findUser, updateUser } from "@/lib/users";

type Context = { params: Promise<{ id: string }> };

const invalidId = () =>
  errorResponse(400, "invalid_data", "El identificador no es válido.");
const notFound = () =>
  errorResponse(404, "not_found", "No encontramos esa cuenta.");

export async function GET(request: NextRequest, { params }: Context) {
  if (!(await getSessionUser(request))) return unauthorized();
  const id = parseId((await params).id);
  if (id === null) return invalidId();

  const user = await findUser(id);
  return user ? Response.json(user) : notFound();
}

export async function PATCH(request: NextRequest, { params }: Context) {
  if (!(await getSessionUser(request))) return unauthorized();
  const id = parseId((await params).id);
  if (id === null) return invalidId();

  const input = parseUserChanges(await readJson(request));
  if (!input.ok) return errorResponse(400, "invalid_data", input.message);

  try {
    const user = await updateUser(id, input.data);
    return user ? Response.json(user) : notFound();
  } catch (error) {
    if (error instanceof EmailTakenError) {
      return errorResponse(
        409,
        "email_taken",
        "Ya existe una cuenta con ese correo.",
      );
    }
    throw error;
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const sessionUser = await getSessionUser(request);
  if (!sessionUser) return unauthorized();
  const id = parseId((await params).id);
  if (id === null) return invalidId();
  // Así nadie se queda sin acceso por error ni se borra la última cuenta.
  if (id === sessionUser.id) {
    return errorResponse(
      409,
      "own_account",
      "No puedes eliminar tu propia cuenta.",
    );
  }

  return (await deleteUser(id))
    ? new Response(null, { status: 204 })
    : notFound();
}
