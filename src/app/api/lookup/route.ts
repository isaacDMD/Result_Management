import { requireStaff } from "@/lib/auth";
import { lookupParticipant } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";

export async function POST(request: Request) {
  const staff = await requireStaff(request, ["admin", "proctor"]);
  if (staff instanceof Response) return staff;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const body = (await request.json()) as { lookup?: string };
    const result = await lookupParticipant(body.lookup ?? "");
    return Response.json({
      participant: {
        id: result.participant.id,
        name: result.participant.name,
        school: result.participant.school,
        short_code: result.participant.short_code,
        token: result.participant.token,
        track: result.participant.track,
        last_name: result.participant.last_name,
        first_name: result.participant.first_name,
      },
      solved: result.solved,
      score: result.score,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Participant introuvable" },
      { status: 404 },
    );
  }
}
