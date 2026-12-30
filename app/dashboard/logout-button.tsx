"use client";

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
    <div className="flex flex-wrap items-center gap-3">
      <p role="alert" className="text-sm text-destructive empty:hidden">
        {failed && "No pudimos cerrar la sesión. Inténtalo de nuevo."}
      </p>
      <Button variant="outline" disabled={pending} onClick={handleClick}>
        Cerrar sesión
      </Button>
    </div>
  );
}
