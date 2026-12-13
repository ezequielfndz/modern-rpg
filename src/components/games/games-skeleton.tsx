// Lugar reservado mientras carga la lista de juegos: ocupa casi lo mismo que la lista real
// (filtro, cantidad y tarjetas), así la página no salta cuando llegan los datos.
const PULSE = "motion-safe:animate-pulse";

export function GamesSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mt-6">
      <span className="sr-only">Cargando juegos…</span>
      <div aria-hidden="true">
        <div data-skeleton="filter" className={`h-[3.75rem] rounded-md bg-muted ${PULSE}`} />
        <div data-skeleton="count" className={`mt-6 h-5 w-20 rounded bg-muted ${PULSE}`} />
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} data-skeleton="card" className="glass flex flex-col overflow-hidden rounded-xl">
              <div className={`aspect-[3/4] bg-muted ${PULSE}`} />
              <div className="flex flex-col gap-2 p-4">
                <div className={`h-6 w-3/4 rounded bg-muted ${PULSE}`} />
                <div className={`h-4 w-1/2 rounded bg-muted ${PULSE}`} />
                <div className={`h-6 w-1/3 rounded bg-muted ${PULSE}`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
