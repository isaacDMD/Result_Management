import { requireStaff } from "@/lib/auth";
import { assignTrack, removeParticipant } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const { id } = await context.params;
    const body = (await request.json()) as { track?: string };
    await assignTrack(id, body.track ?? "");
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Mise à jour impossible" },
      { status: 400 },
    );
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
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
