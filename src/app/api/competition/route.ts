import { requireStaff } from "@/lib/auth";
import { updateCompetition } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";

export async function PATCH(request: Request) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const body = (await request.json()) as {
      name?: string;
      venue?: string;
      starts_at?: string | null;
      status?: "draft" | "live" | "closed";
    };
    const competition = await updateCompetition(body);
    return Response.json(competition);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Mise à jour impossible" },
      { status: 400 },
    );
  }
}
