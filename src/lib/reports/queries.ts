import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { OpenReport } from "./types";

type ReportRow = Omit<OpenReport, "target">;
type GameRow = { id: string; slug: string; title: string };
type ReviewRow = {
  id: string;
  body: string;
  profiles: { username: string } | null;
  games: { slug: string; title: string } | null;
};

type ThreadRow = { id: string; title: string; body: string; hidden: boolean; closed: boolean; profiles: { username: string } | null };
type ReplyRow = {
  id: string;
  thread_id: string;
  body: string;
  hidden: boolean;
  profiles: { username: string } | null;
  threads: { title: string } | null;
};

const EXCERPT = 300;
const excerptOf = (text: string) => (text.length > EXCERPT ? `${text.slice(0, EXCERPT)}…` : text);

// Los reportes abiertos, del más viejo al más nuevo, con el contenido reportado.
export async function listOpenReports(): Promise<OpenReport[]> {
  await requireAdmin();
  const supabase = await createClient();

  const { data } = await supabase
    .from("reports")
    .select("id, target_type, target_id, reason, details, created_at, reporter:profiles!reporter_id(username)")
    .eq("status", "open")
    .order("created_at", { ascending: true });
  const reports = (data ?? []) as unknown as ReportRow[];
  if (reports.length === 0) return [];

  const idsOf = (type: string) => reports.filter((r) => r.target_type === type).map((r) => r.target_id);
  const gameIds = idsOf("game");
  const reviewIds = idsOf("review");
  const threadIds = idsOf("thread");
  const replyIds = idsOf("reply");

  const games = new Map<string, GameRow>();
  if (gameIds.length > 0) {
    const { data: rows } = await supabase.from("games").select("id, slug, title").in("id", gameIds);
    for (const g of (rows ?? []) as GameRow[]) games.set(g.id, g);
  }

  const reviews = new Map<string, ReviewRow>();
  if (reviewIds.length > 0) {
    const { data: rows } = await supabase
      .from("reviews")
      .select("id, body, profiles(username), games(slug, title)")
      .in("id", reviewIds);
    for (const r of (rows ?? []) as unknown as ReviewRow[]) reviews.set(r.id, r);
  }

  const threads = new Map<string, ThreadRow>();
  if (threadIds.length > 0) {
    const { data: rows } = await supabase.from("threads").select("id, title, body, hidden, closed, profiles(username)").in("id", threadIds);
    for (const t of (rows ?? []) as unknown as ThreadRow[]) threads.set(t.id, t);
  }

  const replies = new Map<string, ReplyRow>();
  if (replyIds.length > 0) {
    const { data: rows } = await supabase
      .from("thread_replies")
      .select("id, thread_id, body, hidden, profiles(username), threads(title)")
      .in("id", replyIds);
    for (const r of (rows ?? []) as unknown as ReplyRow[]) replies.set(r.id, r);
  }

  const whoOf = (profile: { username: string } | null) => (profile?.username ? `@${profile.username}` : "alguien");

  return reports.map((report) => {
    if (report.target_type === "game") {
      const g = games.get(report.target_id);
      return { ...report, target: g ? { title: g.title, href: `/juegos/${g.slug}`, excerpt: null } : null };
    }
    if (report.target_type === "thread") {
      const t = threads.get(report.target_id);
      if (!t) return { ...report, target: null };
      return {
        ...report,
        target: {
          title: `Hilo de ${whoOf(t.profiles)}: ${t.title}`,
          href: `/discusiones/${t.id}`,
          excerpt: excerptOf(t.body),
          moderation: { kind: "thread", id: t.id, hidden: t.hidden, closed: t.closed },
        },
      };
    }
    if (report.target_type === "reply") {
      const p = replies.get(report.target_id);
      if (!p) return { ...report, target: null };
      return {
        ...report,
        target: {
          title: `Respuesta de ${whoOf(p.profiles)} en ${p.threads?.title ?? "un hilo"}`,
          href: `/discusiones/${p.thread_id}#respuesta-${p.id}`,
          excerpt: excerptOf(p.body),
          moderation: { kind: "reply", id: p.id, hidden: p.hidden },
        },
      };
    }
    const r = reviews.get(report.target_id);
    if (!r) return { ...report, target: null };
    return {
      ...report,
      target: {
        title: `Reseña de ${whoOf(r.profiles)} en ${r.games?.title ?? "un juego"}`,
        href: r.games ? `/juegos/${r.games.slug}` : "/juegos",
        excerpt: excerptOf(r.body),
      },
    };
  });
}
