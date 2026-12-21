import { requireViewer } from "@/lib/auth";
import { addProblem } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";

export async function POST(request: Request) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const body = (await request.json()) as {
      number?: number;
      title?: string;
      points?: number;
      track?: string;
    };
    const problem = await addProblem({
      number: Number(body.number),
      title: body.title ?? "",
      points: Number(body.points ?? 1),
      track: body.track,
    });
    return Response.json(problem);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Ajout impossible" },
      { status: 400 },
    );
  }
}
