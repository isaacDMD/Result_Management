import { requireStaff } from "@/lib/auth";
import { validateProblem } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";

export async function POST(request: Request) {
  const staff = await requireStaff(request, ["admin", "proctor"]);
  if (staff instanceof Response) return staff;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const body = (await request.json()) as {
      lookup?: string;
      problemNumber?: number;
      proctorName?: string;
    };
    const result = await validateProblem({
      lookup: body.lookup ?? "",
      problemNumber: Number(body.problemNumber),
      proctorName: body.proctorName?.trim() || staff.name,
    });
    return Response.json({
      participant_name: result.participant.name,
      problem_number: result.problem.number,
      points: result.problem.points,
      score: result.score,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Validation impossible" },
      { status: 400 },
    );
  }
}
