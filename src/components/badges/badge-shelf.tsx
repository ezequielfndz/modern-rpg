import { BACKGROUNDS, isBackgroundId } from "@/lib/badges/backgrounds";
import type { Badge, EarnedBadge } from "@/lib/badges/types";
import { BadgeIcon } from "./badge-icon";

const dateFormat = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  day: "numeric",
  month: "long",
  year: "numeric",
});

// La estantería: todas las insignias del catálogo, las ganadas con su fecha y las demás como bloqueadas
// con la descripción de cómo conseguirlas. El texto de las bloqueadas no se atenúa para que se lea bien.
export function BadgeShelf({ catalog, earned }: { catalog: Badge[]; earned: EarnedBadge[] }) {
  if (catalog.length === 0) return null;

  const earnedAt = new Map(earned.map((e) => [e.badge_slug, e.earned_at]));
  const count = catalog.filter((b) => earnedAt.has(b.slug)).length;

  return (
    <section aria-labelledby="insignias" className="mt-10">
      <h2 id="insignias" className="font-display text-2xl font-bold">
        Insignias
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {count} de {catalog.length}
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {catalog.map((badge) => {
          const at = earnedAt.get(badge.slug);
          const background = isBackgroundId(badge.background) ? BACKGROUNDS[badge.background].label : null;
          return (
            <li
              key={badge.slug}
              className={
                at
                  ? "flex gap-3 rounded-xl border border-primary bg-primary/10 p-4"
                  : "flex gap-3 rounded-xl border border-dashed border-border p-4"
              }
            >
              <BadgeIcon slug={badge.slug} className={at ? "mt-0.5 size-7 shrink-0 text-primary" : "mt-0.5 size-7 shrink-0 text-muted-foreground opacity-70"} />
              <div className="min-w-0">
                <h3 className="font-semibold">{badge.name}</h3>
                <p className="text-sm text-muted-foreground">{badge.description}</p>
                {background && <p className="mt-1 text-sm text-muted-foreground">Desbloquea el fondo «{background}»</p>}
                <p className="mt-2 text-sm font-medium">
                  {at ? `Ganada el ${dateFormat.format(new Date(at))}` : "Bloqueada"}
                  {!at && badge.manual && <span className="font-normal text-muted-foreground"> · La entrega el equipo a mano</span>}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
