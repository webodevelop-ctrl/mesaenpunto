import type { Metadata } from "next";
import { ReservationView } from "./reservation-view";

export const metadata: Metadata = {
  title: "Tu reserva · Chez Lina",
  // La dirección lleva el token: fuera de los buscadores.
  robots: { index: false, follow: false },
};

export default async function ReservationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return <ReservationView token={(await params).token} />;
}
