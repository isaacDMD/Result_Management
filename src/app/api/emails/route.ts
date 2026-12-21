import { requireStaff } from "@/lib/auth";
import { listEmails, sendQrEmails, sendRecapEmails } from "@/lib/competition";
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
    const body = (await request.json()) as { kind?: "qr" | "recap" };
    const result =
      body.kind === "recap" ? await sendRecapEmails() : await sendQrEmails(requestOrigin(request));
    return Response.json({ ...result, mail_mode: mailMode() });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Envoi impossible" },
      { status: 400 },
    );
  }
}
