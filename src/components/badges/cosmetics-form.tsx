"use client";

import { useState, useTransition } from "react";
import { Label } from "@/components/ui/label";
import { saveCosmetics } from "@/lib/badges/actions";
import { backgroundStyle } from "@/lib/badges/background-styles";
import { BACKGROUND_IDS, BACKGROUNDS, isBackgroundId } from "@/lib/badges/backgrounds";
import type { Badge, Cosmetics } from "@/lib/badges/types";

type Props = {
  catalog: Badge[];
  // Slugs de las insignias que la persona ya ganó.
  earned: string[];
  current: Cosmetics;
};

const SELECT_CLASS =
  "h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60";

// Insignia destacada y fondo del perfil. Cada cambio se guarda al momento, como los favoritos.
export function CosmeticsForm({ catalog, earned, current }: Props) {
  const [badge, setBadge] = useState(current.featured_badge ?? "");
  const [background, setBackground] = useState(current.background);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const owned = new Set(earned);
  const mine = catalog.filter((b) => owned.has(b.slug));
  // Qué insignia desbloquea cada fondo; los que ninguna desbloquea son de todos.
  const unlockedBy = new Map(catalog.filter((b) => b.background).map((b) => [b.background as string, b]));

  function save(nextBadge: string, nextBackground: string) {
    setMessage(null);
    startTransition(async () => {
      const result = await saveCosmetics({ featured_badge: nextBadge === "" ? null : nextBadge, background: nextBackground });
      setMessage(result.ok ? { kind: "ok", text: "Guardado." } : { kind: "error", text: result.error });
    });
  }

  const previewStyle = isBackgroundId(background) ? backgroundStyle(background) : undefined;

  return (
    <div className="glass flex max-w-2xl flex-col gap-5 rounded-xl p-6">
      <div className="flex flex-col gap-2">
        <Label htmlFor="cosmetics-badge">Insignia destacada</Label>
        <select
          id="cosmetics-badge"
          value={badge}
          disabled={pending || mine.length === 0}
          onChange={(event) => {
            setBadge(event.target.value);
            save(event.target.value, background);
          }}
          className={SELECT_CLASS}
        >
          <option value="">Automática (la más difícil de conseguir)</option>
          {mine.map((b) => (
            <option key={b.slug} value={b.slug}>
              {b.name}
            </option>
          ))}
        </select>
        {mine.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no ganaste ninguna insignia. Mirá cómo conseguirlas en tu perfil.</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="cosmetics-background">Fondo del perfil</Label>
        <select
          id="cosmetics-background"
          value={background}
          disabled={pending}
          onChange={(event) => {
            setBackground(event.target.value);
            save(badge, event.target.value);
          }}
          className={SELECT_CLASS}
        >
          {BACKGROUND_IDS.map((id) => {
            const unlocker = unlockedBy.get(id);
            const locked = unlocker !== undefined && !owned.has(unlocker.slug);
            return (
              <option key={id} value={id} disabled={locked}>
                {BACKGROUNDS[id].label}
                {locked ? ` (bloqueado: falta ${unlocker.name})` : ""}
              </option>
            );
          })}
        </select>
        <div
          data-testid="background-preview"
          style={previewStyle}
          className="glass mt-1 flex h-24 max-w-sm items-end rounded-xl p-3 text-sm text-muted-foreground"
        >
          Así se verá la cabecera de tu perfil.
        </div>
      </div>

      <div aria-live="polite" className="min-h-5 text-sm">
        {message?.kind === "ok" && <p className="text-muted-foreground">{message.text}</p>}
        {message?.kind === "error" && <p className="text-destructive">{message.text}</p>}
      </div>
    </div>
  );
}
