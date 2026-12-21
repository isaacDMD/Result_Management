import { Suspense } from "react";
import { connection } from "next/server";
import { LeaderboardApp } from "@/components/leaderboard-app";
import { getSnapshot } from "@/lib/competition";

export default function LeaderboardPage() {
  return (
    <Suspense fallback={<p className="p-6">Chargement du classement…</p>}>
      <LeaderboardContent />
    </Suspense>
  );
}

async function LeaderboardContent() {
  await connection();
  const snapshot = await getSnapshot();
  return (
    <LeaderboardApp
      initial={{
        competition: {
          name: snapshot.competition.name,
          venue: snapshot.competition.venue,
          status: snapshot.competition.status,
          is_sample: snapshot.competition.is_sample,
        },
        problems: snapshot.problems.map((problem) => ({
          track: problem.track,
          level: problem.level,
          number: problem.number,
          title: problem.title,
          points: problem.points,
        })),
        leaderboard: snapshot.leaderboard.map((row) => ({
          participant_id: row.participant_id,
          name: row.name,
          school: "",
          track: row.track,
          score: row.score,
          solved: row.solved,
          last_validated_at: null,
          problems: row.problems,
        })),
        activity: snapshot.activity.filter((item) => /problème|Validation/i.test(item.message)),
        stats: snapshot.stats,
      }}
    />
  );
}
