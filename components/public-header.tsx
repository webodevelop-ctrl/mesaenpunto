import { Phone } from "lucide-react";
import Link from "next/link";
import { RESTAURANT_PHONE, RESTAURANT_PHONE_LINK } from "@/lib/restaurant";
import { cn } from "@/lib/utils";

const link =
  "rounded-sm underline-offset-[0.35em] outline-none focus-visible:ring-3 focus-visible:ring-current";

export function PublicHeader({ overPhoto = false }: { overPhoto?: boolean }) {
  return (
    <header
      className={cn(
        "flex h-16 items-center justify-between px-4 md:h-20 md:px-8",
        overPhoto && "absolute inset-x-0 top-0 z-10 text-white",
      )}
    >
      <Link
        href="/"
        className={cn(link, "font-display text-2xl font-extrabold md:text-3xl")}
      >
        Chez Lina
      </Link>
      <a
        href={RESTAURANT_PHONE_LINK}
        aria-label={`Llamar al ${RESTAURANT_PHONE}`}
        className={cn(
          link,
          "flex h-11 items-center gap-1.5 font-medium tabular-nums hover:underline",
        )}
      >
        <Phone aria-hidden className="size-4" />
        <span className="md:hidden">Llamar</span>
        <span className="hidden md:inline">{RESTAURANT_PHONE}</span>
      </a>
    </header>
  );
}
