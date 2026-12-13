// Lugar reservado mientras carga el panel de juego y los rankings de /trivia.
const PULSE = "motion-safe:animate-pulse";

export function TriviaSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mt-10">
      <span className="sr-only">Cargando la trivia…</span>
      <div aria-hidden="true">
        <div className={`h-8 w-24 rounded bg-muted ${PULSE}`} />
        <div data-skeleton="play" className={`mt-4 h-28 rounded-xl bg-muted ${PULSE}`} />
        <div className={`mt-12 h-8 w-32 rounded bg-muted ${PULSE}`} />
        <div className="mt-4 grid gap-8 md:grid-cols-2">
          <div data-skeleton="ranking" className={`h-80 rounded-xl bg-muted ${PULSE}`} />
          <div data-skeleton="ranking" className={`h-80 rounded-xl bg-muted ${PULSE}`} />
        </div>
      </div>
    </div>
  );
}
