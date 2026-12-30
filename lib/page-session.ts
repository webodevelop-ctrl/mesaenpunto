import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "./session.ts";
import type { User } from "./users.ts";

/**
 * Protege una página del personal: sin sesión, lleva a `/login`.
 * Se llama en cada página, no en un layout, que no se vuelve a ejecutar al
 * navegar entre sus páginas.
 */
export async function requirePageUser(): Promise<User> {
  const user = await getSessionUser({ cookies: await cookies() });
  if (!user) redirect("/login");
  return user;
}
