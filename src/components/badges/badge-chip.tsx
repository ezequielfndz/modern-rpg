import type { Badge } from "@/lib/badges/types";
import { BadgeIcon } from "./badge-icon";

// Una insignia con una descripción breve. El tooltip se abre al pasar el cursor, al enfocarla con el teclado
// y al tocarla (tocar enfoca), sin JavaScript. idPrefix evita ids repetidos si la misma insignia aparece dos veces.
export function BadgeChip({ badge, idPrefix }: { badge: Badge; idPrefix: string }) {
  const tooltipId = `${idPrefix}-${badge.slug}`;

  return (
    <span className="group relative inline-flex">
      <span
        tabIndex={0}
        aria-describedby={tooltipId}
        className="inline-flex cursor-help items-center gap-2 rounded-full border border-primary bg-primary/10 px-3.5 py-1.5 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <BadgeIcon slug={badge.slug} className="size-5 text-primary" />
        {badge.name}
      </span>
      <span
        id={tooltipId}
        role="tooltip"
        className="pointer-events-none invisible absolute top-full left-0 z-20 mt-2 w-60 max-w-[calc(100vw-3rem)] rounded-lg border border-border bg-popover px-3 py-2 text-sm font-normal text-popover-foreground shadow-lg group-focus-within:visible group-hover:visible"
      >
        {badge.description}
      </span>
    </span>
  );
}
