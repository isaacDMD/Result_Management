import { requireViewer } from "@/lib/auth";
import { getSnapshot } from "@/lib/competition";
import { mailMode } from "@/lib/mail";

export async function GET(request: Request) {
  const denied = await requireViewer(request);
  if (denied) return denied;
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
