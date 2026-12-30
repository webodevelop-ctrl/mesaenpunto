"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleClick() {
    setPending(true);
    setFailed(false);
    const response = await fetch("/api/auth", { method: "DELETE" }).catch(
      () => null,
    );
    // Un 401 indica que la sesión ya había terminado.
    if (response?.ok || response?.status === 401) {
      router.replace("/login");
      router.refresh();
      return;
    }
    setFailed(true);
    setPending(false);
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="touch"
        className="px-3"
        data-leaves-page
        disabled={pending}
        onClick={handleClick}
      >
        <LogOut aria-hidden className="size-5 lg:size-4" />
        <span className="max-md:sr-only">Cerrar sesión</span>
      </Button>
      <p
        role="alert"
        className="absolute top-full right-0 mt-2 w-60 rounded-lg border bg-white p-3 text-sm text-destructive empty:hidden"
      >
        {failed && "No pudimos cerrar la sesión. Inténtalo de nuevo."}
      </p>
    </div>
  );
}
