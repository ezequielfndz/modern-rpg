import { createClient } from "@/lib/supabase/server";
import { idSchema } from "./schema";
import {
  MAX_REPLIES,
  PAGE_SIZE,
  type Reply,
  type SuggestionStatus,
  type ThreadCategory,
  type ThreadDetail,
  type ThreadKind,
  type ThreadSummary,
} from "./types";

type ThreadRow = {
  id: string;
  author_id: string;
  kind: ThreadKind;
  category: ThreadCategory | null;
  status: SuggestionStatus | null;
  title: string;
  body: string;
  spoiler: boolean;
  closed: boolean;
  hidden: boolean;
  created_at: string;
  last_activity_at: string;
  profiles: { username: string; display_name: string | null } | null;
  games: { slug: string; title: string } | null;
  thread_replies: Array<{ count: number }> | null;
};

const COLUMNS =
  "id, author_id, kind, category, status, title, body, spoiler, closed, hidden, created_at, last_activity_at, profiles(username, display_name), thread_replies(count)";

function toSummary(row: ThreadRow): ThreadSummary {
  return {
    id: row.id,
    kind: row.kind,
    category: row.category,
    status: row.status,
    title: row.title,
    spoiler: row.spoiler,
    closed: row.closed,
    hidden: row.hidden,
    created_at: row.created_at,
    last_activity_at: row.last_activity_at,
    author: row.profiles ? { username: row.profiles.username, display_name: row.profiles.display_name } : null,
    game: row.games ? { slug: row.games.slug, title: row.games.title } : null,
    reply_count: row.thread_replies?.[0]?.count ?? 0,
  };
}

export type ListThreadsOptions = {
  kind: ThreadKind;
  category?: ThreadCategory;
  status?: SuggestionStatus;
  gameSlug?: string;
  page?: number;
};

// Hilos por última actividad, de a PAGE_SIZE. Se piden uno más para saber si hay otra página.
export async function listThreads(options: ListThreadsOptions): Promise<{ threads: ThreadSummary[]; hasMore: boolean }> {
  const page = Number.isInteger(options.page) && (options.page as number) >= 1 ? (options.page as number) : 1;
  const from = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();
  let query = supabase
    .from("threads")
    .select(`${COLUMNS}, games${options.gameSlug ? "!inner" : ""}(slug, title)`)
    .eq("kind", options.kind);

  if (options.category) query = query.eq("category", options.category);
  if (options.status) query = query.eq("status", options.status);
  if (options.gameSlug) query = query.eq("games.slug", options.gameSlug);

  const { data } = await query.order("last_activity_at", { ascending: false }).range(from, from + PAGE_SIZE);

  const rows = (data ?? []) as unknown as ThreadRow[];
  return { threads: rows.slice(0, PAGE_SIZE).map(toSummary), hasMore: rows.length > PAGE_SIZE };
}

export async function getThread(id: string): Promise<ThreadDetail | null> {
  if (!idSchema.safeParse(id).success) return null;

  const supabase = await createClient();
  const { data } = await supabase.from("threads").select(`${COLUMNS}, games(slug, title)`).eq("id", id).maybeSingle();
  if (!data) return null;

  const row = data as unknown as ThreadRow;
  return { ...toSummary(row), body: row.body, author_id: row.author_id };
}

export async function listReplies(threadId: string): Promise<Reply[]> {
  if (!idSchema.safeParse(threadId).success) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("thread_replies")
    .select("id, thread_id, author_id, body, spoiler, hidden, created_at, profiles(username)")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true })
    .limit(MAX_REPLIES);

  return ((data ?? []) as unknown as Array<Omit<Reply, "author"> & { profiles: { username: string } | null }>).map(
    ({ profiles, ...reply }) => ({ ...reply, author: profiles ? { username: profiles.username } : null }),
  );
}

// Las últimas discusiones de un juego, para su ficha.
export async function listGameThreads(gameId: string, limit = 3): Promise<ThreadSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("threads")
    .select(`${COLUMNS}, games(slug, title)`)
    .eq("kind", "discusion")
    .eq("game_id", gameId)
    .order("last_activity_at", { ascending: false })
    .limit(limit);

  return ((data ?? []) as unknown as ThreadRow[]).map(toSummary);
}
