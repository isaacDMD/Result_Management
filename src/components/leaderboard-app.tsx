"use client";

import { useCallback, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { useLive } from "@/hooks/use-live";
import { api } from "@/lib/client";
import type { Activity, LeaderboardRow } from "@/lib/types";

type Board = {
  competition: { name: string; venue: string; status: string; is_sample: boolean };
  problems: Array<{ number: number; title: string; points: number }>;
  leaderboard: LeaderboardRow[];
  activity: Activity[];
  stats: { participants: number; validations: number; max_score: number };
};

export function LeaderboardApp({ initial }: { initial: Board }) {
  const [data, setData] = useState<Board>(initial);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<Board>("/api/leaderboard"));
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Classement indisponible");
    }
  }, []);

  useLive(load);

  return (
    <AppShell current="/classement">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] text-[#9a5b12] uppercase">Temps réel</p>
          <h1 className="font-heading text-4xl">{data?.competition.name ?? "Classement"}</h1>
          <p className="text-sm text-[#5c6b75]">{data?.competition.venue}</p>
        </div>
        {data?.competition.is_sample ? <Badge>Données d&apos;exemple</Badge> : null}
      </div>
      {error ? <p className="text-destructive">{error}</p> : null}
      {data.leaderboard.length === 0 ? (
        <p className="rounded-3xl bg-white/80 p-6">Aucun participant inscrit pour le moment.</p>
      ) : null}
      {data ? (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
          <ol className="space-y-2">
            {data.leaderboard.map((row, index) => (
              <li
                key={row.participant_id}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-3xl border border-[#e2d4bc] bg-white/85 px-4 py-3"
              >
                <span className="flex size-10 items-center justify-center rounded-2xl bg-[#12202b] font-heading text-lg text-[#f3c56b]">
                  {rankOf(data.leaderboard, index)}
                </span>
                <div>
                  <p className="font-medium">{row.name}</p>
                  <p className="text-xs text-[#5c6b75]">
                    {row.school || "—"} · {row.solved} problème{row.solved > 1 ? "s" : ""}
                    {row.problems.length ? ` · P${row.problems.join(" P")}` : ""}
                  </p>
                </div>
                <p className="font-heading text-3xl">{row.score}</p>
              </li>
            ))}
          </ol>
          <aside className="rounded-3xl bg-[#12202b] p-5 text-[#f7f1e6]">
            <h2 className="font-heading text-xl">Dernières validations</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {data.activity.length === 0 ? <li>Aucune activité pour l&apos;instant.</li> : null}
              {data.activity.map((item) => (
                <li key={item.id} className="border-b border-white/10 pb-2">
                  {item.message}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      ) : null}
    </AppShell>
  );
}

function rankOf(rows: LeaderboardRow[], index: number): number {
  const score = rows[index]?.score;
  const first = rows.findIndex((row) => row.score === score);
  return first + 1;
}
