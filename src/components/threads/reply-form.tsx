"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createReply } from "@/lib/threads/actions";

// Responder a un hilo. Si falla, el texto queda para no perderlo; si sale bien, se vacía y la página se refresca.
export function ReplyForm({ threadId }: { threadId: string }) {
  const uid = useId();
  const router = useRouter();
  const [body, setBody] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (body.trim().length === 0) return setMessage({ kind: "error", text: "Escribí tu respuesta." });
    setMessage(null);

    startTransition(async () => {
      const result = await createReply({ thread_id: threadId, body, spoiler });
      if (result.ok) {
        setBody("");
        setSpoiler(false);
        setMessage({ kind: "ok", text: "Respuesta publicada." });
        router.refresh();
      } else {
        setMessage({ kind: "error", text: result.error });
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="glass flex flex-col gap-4 rounded-xl p-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`reply-${uid}`}>Tu respuesta</Label>
        <Textarea id={`reply-${uid}`} value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={3000} />
        <p className="text-sm text-muted-foreground" aria-hidden="true">
          {body.length}/3000
        </p>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={spoiler}
          onChange={(e) => setSpoiler(e.target.checked)}
          className="size-4 cursor-pointer accent-[var(--primary)]"
        />
        Contiene spoilers
      </label>
      <div aria-live="polite" className="min-h-5 text-sm">
        {message?.kind === "ok" && <p className="text-muted-foreground">{message.text}</p>}
        {message?.kind === "error" && (
          <p role="alert" className="text-destructive">
            {message.text}
          </p>
        )}
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Publicando…" : "Responder"}
        </Button>
      </div>
    </form>
  );
}
