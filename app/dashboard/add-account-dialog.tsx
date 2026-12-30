"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { callApi } from "@/lib/client-api";

const FIELD = "h-11 lg:h-9";

export function AddAccountDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setPending(true);
    const result = await callApi<{ name: string }>("/api/users", "POST", {
      name: form.get("name"),
      email: form.get("email"),
      password: form.get("password"),
    });
    setPending(false);
    if (result.ok) setAdded(result.data.name);
    else if (result.status === 401) router.replace("/login");
    else setError(result.message);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setError(null);
          setAdded(null);
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="touch" />}>
        Agregar una cuenta
      </DialogTrigger>
      <DialogContent className="sm:max-w-md sm:p-6">
        <DialogHeader>
          <DialogTitle>
            {added ? "Cuenta agregada" : "Agregar una cuenta"}
          </DialogTitle>
          <DialogDescription role={added ? "status" : undefined}>
            {added
              ? `${added} ya puede entrar con su correo y la contraseña inicial.`
              : "Para otra persona del equipo. Tendrá los mismos permisos que tú."}
          </DialogDescription>
        </DialogHeader>
        {added ? (
          <DialogClose render={<Button size="touch" />}>Listo</DialogClose>
        ) : (
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="account-name">Nombre</FieldLabel>
                <Input
                  id="account-name"
                  name="name"
                  autoComplete="off"
                  maxLength={100}
                  required
                  className={FIELD}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="account-email">Correo</FieldLabel>
                <Input
                  id="account-email"
                  name="email"
                  type="email"
                  autoComplete="off"
                  maxLength={254}
                  required
                  className={FIELD}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="account-password">
                  Contraseña inicial
                </FieldLabel>
                {/* Se ve al escribirla, porque hay que dársela a otra persona. */}
                <Input
                  id="account-password"
                  name="password"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  minLength={12}
                  maxLength={128}
                  required
                  aria-describedby="account-password-help"
                  className={FIELD}
                />
                <FieldDescription id="account-password-help">
                  12 caracteres o más. Dásela tú: el sitio no la envía.
                </FieldDescription>
              </Field>
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" size="touch" disabled={pending}>
                {pending ? "Agregando…" : "Agregar cuenta"}
              </Button>
            </FieldGroup>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
