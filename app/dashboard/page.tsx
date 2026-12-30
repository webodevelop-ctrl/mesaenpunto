import type { Metadata } from "next";
import { requirePageUser } from "@/lib/page-session";
import { LogoutButton } from "./logout-button";

export const metadata: Metadata = { title: "Gestión · MesaEnPunto" };

// Página provisional: el servicio del día (sección 5.2 de SPEC.md) viene después.
export default async function DashboardPage() {
  const user = await requirePageUser();
  return (
    <main className="flex flex-col gap-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Gestión</h1>
        <LogoutButton />
      </header>
      <p>Hola, {user.name}.</p>
    </main>
  );
}
