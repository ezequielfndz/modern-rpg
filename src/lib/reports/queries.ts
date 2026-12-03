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

const EXCERPT = 300;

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

  return reports.map((report) => {
    if (report.target_type === "game") {
      const g = games.get(report.target_id);
      return { ...report, target: g ? { title: g.title, href: `/juegos/${g.slug}`, excerpt: null } : null };
    }
    const r = reviews.get(report.target_id);
    if (!r) return { ...report, target: null };
    const who = r.profiles?.username ? `@${r.profiles.username}` : "alguien";
    return {
      ...report,
      target: {
        title: `Reseña de ${who} en ${r.games?.title ?? "un juego"}`,
        href: r.games ? `/juegos/${r.games.slug}` : "/juegos",
        excerpt: r.body.length > EXCERPT ? `${r.body.slice(0, EXCERPT)}…` : r.body,
      },
    };
  });
}
