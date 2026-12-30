import type { NextRequest } from "next/server";
import { errorResponse, readJson, unauthorized } from "@/lib/api";
import { hashPassword } from "@/lib/password";
import { getSessionUser } from "@/lib/session";
import { parseNewUser } from "@/lib/user-input";
import { createUser, EmailTakenError, listUsers } from "@/lib/users";

export async function GET(request: NextRequest) {
  if (!(await getSessionUser(request))) return unauthorized();
  return Response.json(await listUsers());
}

export async function POST(request: NextRequest) {
  if (!(await getSessionUser(request))) return unauthorized();

  const input = parseNewUser(await readJson(request));
  if (!input.ok) return errorResponse(400, "invalid_data", input.message);

  const { name, email, password } = input.data;
  try {
    const user = await createUser({
      name,
      email,
      passwordHash: await hashPassword(password),
    });
    return Response.json(user, {
      status: 201,
      headers: { Location: `/api/users/${user.id}` },
    });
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
