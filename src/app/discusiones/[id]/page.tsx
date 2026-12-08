import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArcaneBackdrop } from "@/components/decor/arcane-backdrop";
import { ReplyBox } from "@/components/threads/reply-box";
import { ReplyList } from "@/components/threads/reply-list";
import { ThreadActions } from "@/components/threads/thread-actions";
import { ThreadView } from "@/components/threads/thread-view";
import { getCurrentUser } from "@/lib/auth/session";
import { getThread, listReplies } from "@/lib/threads/queries";

export async function generateMetadata({ params }: PageProps<"/discusiones/[id]">): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const thread = await getThread(id);
  return {
    title: thread ? `${thread.title} | Modern RPG` : "Hilo no encontrado | Modern RPG",
    // Hasta que la moderación esté probada, no se indexa.
    robots: { index: false },
  };
}

export default function ThreadPage({ params }: PageProps<"/discusiones/[id]">) {
  return (
    <section className="relative overflow-x-clip mx-auto w-full max-w-3xl px-4 py-10">
      <ArcaneBackdrop className="top-16 -right-48 w-[52rem]" />
      <Suspense fallback={<p className="text-muted-foreground">Cargando hilo…</p>}>
        <Thread params={params} />
      </Suspense>
    </section>
  );
}

async function Thread({ params }: { params: PageProps<"/discusiones/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const thread = await getThread(id);
  if (!thread) notFound();
  const [replies, user] = await Promise.all([listReplies(thread.id), getCurrentUser()]);
  const viewer = user ? { id: user.id, isAdmin: user.role === "admin" } : null;

  return (
    <>
      <ThreadView thread={thread} />
      <ThreadActions thread={thread} viewer={viewer} />
      <h2 className="mt-10 font-display text-2xl font-bold">Respuestas</h2>
      <div className="mt-4">
        <ReplyList replies={replies} viewer={viewer} />
      </div>
      <div className="mt-6">
        <ReplyBox threadId={thread.id} signedIn={viewer !== null} closed={thread.closed || thread.hidden} />
      </div>
    </>
  );
}
