import { StaffHeader } from "./staff-header";

// Sin control de acceso: cada página llama a `requirePageUser`.
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <StaffHeader />
      {children}
    </>
  );
}
