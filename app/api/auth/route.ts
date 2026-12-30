import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, readJson, unauthorized } from "@/lib/api";
import { verifyPassword } from "@/lib/password";
import {
  clearSessionCookie,
  getSessionUser,
  setSessionCookie,
} from "@/lib/session";
import { parseCredentials } from "@/lib/user-input";
import { findCredentials } from "@/lib/users";

// Si el correo no existe, se compara con este hash: así la respuesta tarda lo
// mismo y no revela qué correos tienen cuenta.
const DUMMY_HASH = `scrypt:${"A".repeat(22)}:${"A".repeat(43)}`;

export async function POST(request: NextRequest) {
  const input = parseCredentials(await readJson(request));
  if (!input.ok) return errorResponse(400, "invalid_data", input.message);

  const account = await findCredentials(input.data.email);
  const matches = await verifyPassword(
    input.data.password,
    account?.passwordHash ?? DUMMY_HASH,
  );
  if (!account || !matches) {
    return errorResponse(
      401,
      "invalid_credentials",
      "El correo o la contraseña no son correctos.",
    );
  }

  const response = new NextResponse(null, { status: 204 });
  setSessionCookie(response, account.id);
  return response;
}

export async function DELETE(request: NextRequest) {
  if (!(await getSessionUser(request))) return unauthorized();
  const response = new NextResponse(null, { status: 204 });
  clearSessionCookie(response);
  return response;
}
