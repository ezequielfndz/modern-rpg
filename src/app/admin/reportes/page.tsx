import Link from "next/link";
import { Suspense } from "react";
import { ReportRow } from "@/components/admin/report-row";
import { listOpenReports } from "@/lib/reports/queries";

// El guardián de /admin (layout) ya exige ser admin; la consulta lo vuelve a exigir.
export default function AdminReportsPage() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Reportes abiertos</h1>
        <Link href="/admin/juegos" className="text-sm text-primary underline underline-offset-4">
          Volver a juegos
        </Link>
      </div>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Cargando reportes…</p>}>
        <OpenReports />
      </Suspense>
    </>
  );
}

async function OpenReports() {
  const reports = await listOpenReports();

  if (reports.length === 0) {
    return <p className="mt-6 text-muted-foreground">No hay reportes abiertos.</p>;
  }

  return (
    <ul className="mt-6 flex max-w-3xl flex-col gap-4">
      {reports.map((r) => (
        <ReportRow key={r.id} report={r} />
      ))}
    </ul>
  );
}
