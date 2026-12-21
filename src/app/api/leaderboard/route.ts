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
        track: problem.track,
        level: problem.level,
        number: problem.number,
        title: problem.title,
        points: problem.points,
      })),
      leaderboard: snapshot.leaderboard.map((row) => ({
        participant_id: row.participant_id,
        name: row.name,
        track: row.track,
        score: row.score,
        solved: row.solved,
        problems: row.problems,
      })),
      activity: snapshot.activity
        .filter((item) => /problème|Validation/i.test(item.message))
        .map((item) => ({
          id: item.id,
          message: item.message,
          created_at: item.created_at,
        })),
      stats: {
        participants: snapshot.stats.participants,
        validations: snapshot.stats.validations,
        max_facile: snapshot.stats.max_facile,
        max_avance: snapshot.stats.max_avance,
        facile: snapshot.stats.facile,
        avance: snapshot.stats.avance,
        unassigned: snapshot.stats.unassigned,
      },
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
