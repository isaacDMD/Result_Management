import { getSnapshot } from "@/lib/competition";
import { mailMode } from "@/lib/mail";

export async function GET() {
  try {
    const snapshot = await getSnapshot();
    return Response.json(
      { ...snapshot, mail_mode: mailMode() },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 },
    );
  }
}
