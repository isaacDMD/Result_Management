import { requireStaff } from "@/lib/auth";
import { addParticipant, importParticipants } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";

export async function POST(request: Request) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const body = (await request.json()) as {
      name?: string;
      last_name?: string;
      first_name?: string;
      email?: string;
      phone?: string;
      school?: string;
      track?: string;
      csv?: string;
    };
    if (body.csv) {
      const result = await importParticipants(body.csv);
      return Response.json(result);
    }
    const participant = await addParticipant({
      name: body.name,
      last_name: body.last_name,
      first_name: body.first_name,
      email: body.email ?? "",
      phone: body.phone,
      school: body.school,
      track: body.track,
    });
    return Response.json(participant);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Inscription impossible" },
      { status: 400 },
    );
  }
}
