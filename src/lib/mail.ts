import nodemailer from "nodemailer";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";

type MailInput = {
  competitionId: string | null;
  participantId: string | null;
  kind: "qr" | "recap";
  to: string;
  subject: string;
  html: string;
  sendHtml?: string;
  attachments?: Array<{ filename: string; content: Buffer; cid: string }>;
};

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_FROM?.trim());
}

export function mailMode(): "smtp" | "preview" {
  return smtpConfigured() ? "smtp" : "preview";
}

export async function sendMail(input: MailInput): Promise<{ status: string; error: string | null }> {
  let status = "preview";
  let error: string | null = null;

  if (smtpConfigured()) {
    try {
      const port = Number(process.env.SMTP_PORT?.trim() || "587");
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth:
          process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
            : undefined,
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: input.to,
        subject: input.subject,
        html: input.sendHtml ?? input.html,
        attachments: input.attachments,
      });
      status = "sent";
    } catch (caught) {
      status = "error";
      error = caught instanceof Error ? caught.message : "Envoi impossible";
    }
  }

  await sql(
    `insert into emails (id, competition_id, participant_id, kind, to_email, subject, body_html, status, error)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      newId(),
      input.competitionId,
      input.participantId,
      input.kind,
      input.to,
      input.subject,
      input.html,
      status,
      error,
    ],
  );

  return { status, error };
}
