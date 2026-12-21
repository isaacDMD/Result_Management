import { findParticipantBadge } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";

const failures = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => ({}))) as { name?: string; email?: string };
  const email = (body.email ?? "").trim().toLowerCase();
  const attempt = failures.get(email);
  if (email && attempt && attempt.resetAt > Date.now() && attempt.count >= 8) {
    return Response.json({ error: "Trop d'essais. Réessayez dans quelques minutes." }, { status: 429 });
  }
  try {
    const token = await findParticipantBadge(body.name ?? "", email);
    failures.delete(email);
    return Response.json({ token }, { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    if (email) {
      const current = failures.get(email);
      failures.set(email, {
        count: current && current.resetAt > Date.now() ? current.count + 1 : 1,
        resetAt: Date.now() + 15 * 60 * 1000,
      });
    }
    return Response.json(
      { error: error instanceof Error ? error.message : "Nom ou email incorrect." },
      { status: 404 },
    );
  }
}
