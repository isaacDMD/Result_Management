import { requireStaff } from "@/lib/auth";
import { refuseCrossSite } from "@/lib/csrf";
import { createStaff, listStaff } from "@/lib/staff";

export async function GET(request: Request) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  return Response.json(
    { staff: await listStaff(), needs_setup: false },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const actor = await requireStaff(request, ["admin"]);
  if (actor instanceof Response) return actor;
  try {
    const body = (await request.json()) as { name?: string; role?: string; code?: string };
    const created = await createStaff({
      name: body.name ?? "",
      role: body.role ?? "",
      code: body.code ?? "",
    });
    return Response.json(created);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Création impossible" },
      { status: 400 },
    );
  }
}
