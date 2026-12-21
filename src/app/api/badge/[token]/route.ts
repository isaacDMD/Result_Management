import { requireViewer } from "@/lib/auth";
import { getSnapshot, lookupParticipant } from "@/lib/competition";
import { qrDataUrl } from "@/lib/qr";

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  try {
    const { token } = await context.params;
    const lookup = await lookupParticipant(token);
    const snapshot = await getSnapshot();
    const qr = await qrDataUrl(lookup.participant.token);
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
