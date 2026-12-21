import { requireStaff } from "@/lib/auth";
import { loadBadgeView } from "@/lib/badge-view";

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  try {
    const { token } = await context.params;
    return Response.json(await loadBadgeView(token), { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Badge introuvable" },
      { status: 404 },
    );
  }
}
