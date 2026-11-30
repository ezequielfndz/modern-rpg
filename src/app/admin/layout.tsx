import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Panel | Modern RPG",
  robots: { index: false, follow: false },
};

// Todo lo que cuelga de /admin pasa por requireAdmin: sin sesión va al login y
// con una cuenta que no es admin se muestra la página 404.
async function AdminGuard({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10">
      <Suspense fallback={<p className="text-muted-foreground">Cargando…</p>}>
        <AdminGuard>{children}</AdminGuard>
      </Suspense>
    </section>
  );
}
