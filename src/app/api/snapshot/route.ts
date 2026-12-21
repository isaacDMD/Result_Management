import { requireStaff } from "@/lib/auth";
import { getSnapshot } from "@/lib/competition";
import { mailMode } from "@/lib/mail";

export async function GET(request: Request) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  try {
    const snapshot = await getSnapshot();
    return Response.json(
      { ...snapshot, mail_mode: mailMode() },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 },
    );
  }
}
