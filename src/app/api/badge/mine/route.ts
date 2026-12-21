import { readBadgeCookie } from "@/lib/badge-session";
import { loadBadgeView } from "@/lib/badge-view";

export async function GET(request: Request) {
  const token = readBadgeCookie(request);
  if (!token) {
    return Response.json({ error: "Ouvrez Mon badge avec votre nom et votre email." }, { status: 401 });
  }
  try {
    return Response.json(await loadBadgeView(token), { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Badge introuvable" },
      { status: 404 },
    );
  }
}
