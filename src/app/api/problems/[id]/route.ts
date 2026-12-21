import { requireStaff } from "@/lib/auth";
import { removeProblem } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const { id } = await context.params;
    await removeProblem(id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Suppression impossible" },
      { status: 400 },
    );
  }
}
