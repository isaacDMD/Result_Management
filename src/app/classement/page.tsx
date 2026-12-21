import { Suspense } from "react";
import { connection } from "next/server";
import { LeaderboardApp } from "@/components/leaderboard-app";
import { SignedOut } from "@/components/signed-out";
import { pageViewer } from "@/lib/auth";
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
  if (!(await pageViewer())) return <SignedOut />;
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
        leaderboard: snapshot.leaderboard,
        activity: snapshot.activity,
        stats: snapshot.stats,
      }}
    />
  );
}
