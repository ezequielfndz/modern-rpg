"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { setSuggestionStatus } from "@/lib/threads/actions";
import { STATUSES, type SuggestionStatus } from "@/lib/threads/types";

// Selector de estado para la administración. Cambia al elegir y avisa el resultado.
export function StatusControl({ threadId, current }: { threadId: string; current: SuggestionStatus }) {
  const uid = useId();
  const router = useRouter();
  const [value, setValue] = useState<SuggestionStatus>(current);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function onChange(next: SuggestionStatus) {
    const previous = value;
    setValue(next);
    setMessage(null);
    startTransition(async () => {
      const result = await setSuggestionStatus(threadId, next);
      if (result.ok) {
        setMessage({ ok: true, text: "Estado actualizado." });
        router.refresh();
      } else {
        setValue(previous);
        setMessage({ ok: false, text: result.error });
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <label htmlFor={`status-${uid}`} className="text-muted-foreground">
        Estado de la sugerencia
      </label>
      <select
        id={`status-${uid}`}
        value={value}
        disabled={pending}
        onChange={(e) => onChange(e.target.value as SuggestionStatus)}
        className="h-9 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
      >
        {STATUSES.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
      <span aria-live="polite" className={message && !message.ok ? "text-destructive" : "text-muted-foreground"}>
        {message?.text}
      </span>
    </div>
  );
}
