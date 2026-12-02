"use client";

import { useState, useTransition } from "react";
import { Label } from "@/components/ui/label";
import { FAVORITE_CATEGORIES, type CategoryId } from "@/lib/profiles/categories";
import { setFavorite } from "@/lib/profiles/actions";

type Props = {
  games: { id: string; title: string }[];
  // Id del juego elegido en cada categoría (las que no tienen favorito no aparecen).
  current: Partial<Record<CategoryId, string>>;
};

// Un selector por categoría. Cada cambio se guarda al momento, sin botón.
export function FavoritesForm({ games, current }: Props) {
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  if (games.length === 0) {
    return <p className="text-muted-foreground">Todavía no hay juegos para elegir.</p>;
  }

  function onChange(category: CategoryId, value: string) {
    setMessage(null);
    startTransition(async () => {
      const result = await setFavorite(category, value === "" ? null : value);
      setMessage(
        result.ok
          ? { kind: "ok", text: "Favorito guardado." }
          : { kind: "error", text: result.error },
      );
    });
  }

  return (
    <div className="glass flex max-w-2xl flex-col gap-5 rounded-xl p-6">
      {FAVORITE_CATEGORIES.map((category) => (
        <div key={category.id} className="flex flex-col gap-2">
          <Label htmlFor={`favorite-${category.id}`}>{category.label}</Label>
          <select
            id={`favorite-${category.id}`}
            defaultValue={current[category.id] ?? ""}
            disabled={pending}
            onChange={(event) => onChange(category.id, event.target.value)}
            className="h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">Ninguno</option>
            {games.map((game) => (
              <option key={game.id} value={game.id}>
                {game.title}
              </option>
            ))}
          </select>
        </div>
      ))}

      <div aria-live="polite" className="min-h-5 text-sm">
        {message?.kind === "ok" && <p className="text-muted-foreground">{message.text}</p>}
        {message?.kind === "error" && <p className="text-destructive">{message.text}</p>}
      </div>
    </div>
  );
}
