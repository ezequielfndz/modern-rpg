import Link from "next/link";
import { CATEGORIES, STATUSES, type ThreadSummary } from "@/lib/threads/types";

const TAG = "rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground";
const LINK =
  "underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

// Etiquetas del hilo: categoría o estado (en texto, no solo color), marcas de cerrado, spoilers y oculto.
export function ThreadTags({ thread }: { thread: ThreadSummary }) {
  const label =
    thread.kind === "sugerencia"
      ? STATUSES.find((s) => s.id === thread.status)?.label
      : CATEGORIES.find((c) => c.id === thread.category)?.label;

  return (
    <>
      {label && <span className="rounded-md border border-primary/60 px-2 py-0.5 text-xs font-medium text-primary">{label}</span>}
      {thread.closed && <span className={TAG}>Cerrado</span>}
      {thread.spoiler && <span className={TAG}>Con spoilers</span>}
      {thread.hidden && <span className="rounded-md border border-destructive px-2 py-0.5 text-xs text-destructive">Oculto</span>}
    </>
  );
}

export function AuthorLink({ author }: { author: { username: string; display_name?: string | null } | null }) {
  if (!author) return <>Anónimo</>;
  return (
    <Link href={`/u/${author.username}`} className={LINK}>
      {author.display_name ?? author.username}
    </Link>
  );
}

export function GameLink({ game }: { game: { slug: string; title: string } }) {
  return (
    <Link href={`/juegos/${game.slug}`} className={LINK}>
      {game.title}
    </Link>
  );
}
