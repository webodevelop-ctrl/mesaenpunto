import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Iniciar sesión · MesaEnPunto" };

export default async function LoginPage() {
  if (await getSessionUser({ cookies: await cookies() })) {
    redirect("/dashboard");
  }
  return (
    <div className="flex min-h-dvh flex-col md:grid md:grid-cols-12">
      <header className="flex bg-primary px-4 pt-14 pb-5 text-white md:col-span-5 md:items-end md:p-8">
        <p className="font-display text-6xl leading-none font-extrabold md:text-8xl">
          Chez Lina
        </p>
      </header>
      <main className="flex px-4 py-10 md:col-span-7 md:items-center md:px-16 lg:px-24">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-4xl leading-none font-extrabold">
            Iniciar sesión
          </h1>
          <p className="mt-3 mb-8 text-ink-soft">Gestión del restaurante</p>
          <LoginForm />
        </div>
      </main>
    </div>
  );
}
