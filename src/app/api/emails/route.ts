import { requireStaff } from "@/lib/auth";
import { emailLooksDeliverable, listEmails, sendQrEmails, sendRecapEmails } from "@/lib/competition";
import { refuseCrossSite } from "@/lib/csrf";
import { mailMode } from "@/lib/mail";
import { requestOrigin } from "@/lib/origin";

export async function GET(request: Request) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  const emails = await listEmails();
  return Response.json({ emails, mail_mode: mailMode() }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const body = (await request.json()) as { kind?: "qr" | "recap"; test_to?: string; participant_id?: string };
    const testTo = body.test_to?.trim().toLowerCase() || undefined;
    const participantId = body.participant_id?.trim() || undefined;
    if (testTo && !emailLooksDeliverable(testTo)) throw new Error("Adresse de test invalide.");
    const result =
      body.kind === "recap"
        ? await sendRecapEmails({ testTo, participantId })
        : await sendQrEmails(requestOrigin(request), { testTo, participantId });
    return Response.json({ ...result, mail_mode: mailMode() });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Envoi impossible" },
      { status: 400 },
    );
  }
}
