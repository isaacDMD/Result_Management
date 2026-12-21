import { getSnapshot, lookupParticipant } from "@/lib/competition";
import { qrDataUrl } from "@/lib/qr";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    const lookup = await lookupParticipant(token);
    const snapshot = await getSnapshot();
    const qr = await qrDataUrl(lookup.participant.token);
    const problems = snapshot.problems
      .filter((problem) => problem.track === lookup.participant.track)
      .map((problem) => ({
        number: problem.number,
        title: problem.title,
        points: problem.points,
        solved: lookup.solved.includes(problem.number),
      }));
    return Response.json(
      {
        competition: snapshot.competition.name,
        venue: snapshot.competition.venue,
        participant: {
          name: lookup.participant.name,
          school: lookup.participant.school,
          short_code: lookup.participant.short_code,
          track: lookup.participant.track,
        },
        qr,
        solved: lookup.solved,
        problems,
        score: lookup.score,
        max_score:
          lookup.participant.track === "avance" ? snapshot.stats.max_avance : snapshot.stats.max_facile,
      },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Badge introuvable" },
      { status: 404 },
    );
  }
}
