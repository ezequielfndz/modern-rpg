import Image from "next/image";
import Link from "next/link";
import { rankingName } from "@/lib/trivia/ranking";
import type { TotalRankingRow, WeeklyRankingRow } from "@/lib/trivia/types";

type Row = WeeklyRankingRow | TotalRankingRow;

function detail(row: Row): string {
  if ("correctCount" in row) return `${row.correctCount} de 10 correctas`;
  return `${row.games} ${row.games === 1 ? "partida" : "partidas"}`;
}

// Un ranking de la trivia. Marca la fila de quien mira con «(vos)».
export function RankingList({
  title,
  headingId,
  note,
  rows,
  currentUserId,
  empty,
}: {
  title: string;
  headingId: string;
  note: string;
  rows: Row[];
  currentUserId: string | null;
  empty: string;
}) {
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="font-display text-xl font-bold">
        {title}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">{note}</p>
      {rows.length === 0 ? (
        <p className="mt-4 text-muted-foreground">{empty}</p>
      ) : (
        <ol className="mt-4 flex flex-col gap-2">
          {rows.map((row) => {
            const name = rankingName(row);
            const mine = row.userId === currentUserId;
            return (
              <li
                key={row.userId}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${mine ? "border-primary bg-muted" : "border-border"}`}
              >
                <span className="w-7 shrink-0 text-center font-display text-lg font-bold">{row.place}</span>
                {row.avatarUrl ? (
                  <Image
                    src={row.avatarUrl}
                    alt=""
                    width={32}
                    height={32}
                    className="size-8 shrink-0 rounded-full border border-border object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-sm text-muted-foreground"
                  >
                    {name.replace("@", "").charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  {row.username ? (
                    <Link href={`/u/${row.username}`} className="font-medium text-primary underline-offset-4 hover:underline">
                      {name}
                    </Link>
                  ) : (
                    <span className="font-medium">{name}</span>
                  )}
                  {mine && <span className="ml-1 text-sm text-muted-foreground">(vos)</span>}
                  <span className="block text-xs text-muted-foreground">{detail(row)}</span>
                </span>
                <span className="shrink-0 font-semibold">{row.score} pts</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
