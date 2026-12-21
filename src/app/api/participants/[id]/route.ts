import { requireViewer } from "@/lib/auth";
import { removeParticipant } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const { id } = await context.params;
    await removeParticipant(id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Suppression impossible" },
      { status: 400 },
    );
  }
}
