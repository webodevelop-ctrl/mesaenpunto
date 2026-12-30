"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LogoutButton } from "./logout-button";

const LINKS = [
  { href: "/dashboard", label: "Servicio" },
  { href: "/dashboard/slots", label: "Cupos" },
];

export function StaffHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-5 border-b bg-white px-4 md:gap-10 md:px-8">
      <p className="font-display text-2xl font-extrabold whitespace-nowrap">
        Chez Lina
      </p>
      <nav aria-label="Gestión" className="flex h-full gap-5 md:gap-7">
        {LINKS.map(({ href, label }) => {
          const current = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex items-center rounded-sm font-medium decoration-2 underline-offset-8 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-current focus-visible:ring-inset",
                current ? "text-primary underline" : "text-ink",
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="-mr-3 ml-auto">
        <LogoutButton />
      </div>
    </header>
  );
}
