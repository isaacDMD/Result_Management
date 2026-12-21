import { getSnapshot } from "@/lib/competition";

export async function GET() {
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
        number: problem.number,
        title: problem.title,
        points: problem.points,
      })),
      leaderboard: snapshot.leaderboard,
      activity: snapshot.activity,
      stats: snapshot.stats,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
