import { requireViewer } from "@/lib/auth";
import { getSnapshot } from "@/lib/competition";

export async function GET(request: Request) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  const snapshot = await getSnapshot();
  return Response.json(
    {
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
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
