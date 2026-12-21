import { requireViewer } from "@/lib/auth";
import { addParticipant, importParticipants } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";

export async function POST(request: Request) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      school?: string;
      csv?: string;
    };
    if (body.csv) {
      const result = await importParticipants(body.csv);
      return Response.json(result);
    }
    const participant = await addParticipant({
      name: body.name ?? "",
      email: body.email ?? "",
      school: body.school,
    });
    return Response.json(participant);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Inscription impossible" },
      { status: 400 },
    );
  }
}
