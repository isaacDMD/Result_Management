import { requireStaff } from "@/lib/auth";
import { refuseCrossSite } from "@/lib/csrf";
import { removeStaff } from "@/lib/staff";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const actor = await requireStaff(request, ["admin"]);
  if (actor instanceof Response) return actor;
  try {
    const { id } = await context.params;
    await removeStaff(id, actor.id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Suppression impossible" },
      { status: 400 },
    );
  }
}
