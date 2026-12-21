import { requireStaff } from "@/lib/auth";
import { refuseCrossSite } from "@/lib/csrf";
import { publishChange } from "@/lib/events";
import { resetSampleCompetition } from "@/lib/seed";

export async function POST(request: Request) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  await resetSampleCompetition();
  publishChange("reset");
  return Response.json({ ok: true });
}
