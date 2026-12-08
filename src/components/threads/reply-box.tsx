import Link from "next/link";
import { ReplyForm } from "./reply-form";

// Lo que va debajo de las respuestas: el formulario, o el motivo por el que no está.
export function ReplyBox({ threadId, signedIn, closed }: { threadId: string; signedIn: boolean; closed: boolean }) {
  if (closed) return null;

  if (!signedIn) {
    return (
      <p className="glass rounded-xl p-5">
        Iniciá sesión para participar.{" "}
        <Link
          href={`/login?next=${encodeURIComponent(`/discusiones/${threadId}`)}`}
          className="text-primary underline underline-offset-4"
        >
          Entrar
        </Link>
      </p>
    );
  }

  return <ReplyForm threadId={threadId} />;
}
