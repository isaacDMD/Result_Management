import { sql } from "@/lib/db";
import { publishChange } from "@/lib/events";
import { escapeHtml } from "@/lib/html";
import { newId, newShortCode, newToken, normalizeLookup } from "@/lib/ids";
import { sendMail } from "@/lib/mail";
import { qrDataUrl } from "@/lib/qr";
import { ensureSampleCompetition } from "@/lib/seed";
import type {
  Activity,
  Competition,
  EmailRecord,
  LeaderboardRow,
  Participant,
  Problem,
  Snapshot,
  Validation,
} from "@/lib/types";

type ValidationRow = Validation & {
  participant_name: string;
  problem_number: number;
  problem_title: string;
  points: number;
};

export async function getCompetition(): Promise<Competition> {
  await ensureSampleCompetition();
  const rows = await sql<Competition>("select * from competitions order by created_at desc limit 1");
  if (!rows[0]) throw new Error("Aucune compétition");
  return rows[0];
}

export async function getSnapshot(): Promise<Snapshot> {
  const competition = await getCompetition();
  const [problems, participants, validations, activity] = await Promise.all([
    sql<Problem>("select * from problems where competition_id = $1 order by number", [competition.id]),
    sql<Participant>("select * from participants where competition_id = $1 order by name", [competition.id]),
    sql<ValidationRow>(
      `select v.*, p.name as participant_name, pr.number as problem_number, pr.title as problem_title, pr.points
       from validations v
       join participants p on p.id = v.participant_id
       join problems pr on pr.id = v.problem_id
       where v.competition_id = $1
       order by v.validated_at desc`,
      [competition.id],
    ),
    sql<Activity>(
      "select * from activity where competition_id = $1 order by created_at desc limit 30",
      [competition.id],
    ),
  ]);

  const leaderboard = buildLeaderboard(participants, problems, validations);
  const maxScore = problems.reduce((sum, problem) => sum + problem.points, 0);

  return {
    competition,
    problems,
    participants,
    validations,
    leaderboard,
    activity,
    stats: {
      participants: participants.length,
      problems: problems.length,
      validations: validations.length,
      max_score: maxScore,
    },
  };
}

function buildLeaderboard(
  participants: Participant[],
  problems: Problem[],
  validations: ValidationRow[],
): LeaderboardRow[] {
  const byParticipant = new Map<string, ValidationRow[]>();
  for (const validation of validations) {
    const list = byParticipant.get(validation.participant_id) ?? [];
    list.push(validation);
    byParticipant.set(validation.participant_id, list);
  }

  return participants
    .map((participant) => {
      const solved = byParticipant.get(participant.id) ?? [];
      const score = solved.reduce((sum, row) => sum + row.points, 0);
      const last = solved
        .map((row) => toIso(row.validated_at))
        .sort()
        .at(-1) ?? null;
      return {
        participant_id: participant.id,
        name: participant.name,
        school: participant.school,
        score,
        solved: solved.length,
        last_validated_at: last,
        problems: solved.map((row) => row.problem_number).sort((a, b) => a - b),
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.solved !== a.solved) return b.solved - a.solved;
      if (a.last_validated_at && b.last_validated_at) {
        return a.last_validated_at.localeCompare(b.last_validated_at);
      }
      if (a.last_validated_at) return -1;
      if (b.last_validated_at) return 1;
      return a.name.localeCompare(b.name, "fr");
    });
}

export async function updateCompetition(input: {
  name?: string;
  venue?: string;
  starts_at?: string | null;
  status?: Competition["status"];
}): Promise<Competition> {
  const competition = await getCompetition();
  const name = input.name?.trim() || competition.name;
  const venue = input.venue ?? competition.venue;
  const startsAt = input.starts_at === undefined ? competition.starts_at : input.starts_at;
  const status = input.status ?? competition.status;
  if (!["draft", "live", "closed"].includes(status)) {
    throw new Error("Statut invalide");
  }
  await sql(
    `update competitions set name = $2, venue = $3, starts_at = $4, status = $5, is_sample = false where id = $1`,
    [competition.id, name, venue, startsAt, status],
  );
  await addActivity(competition.id, `Compétition mise à jour : ${name} (${statusLabel(status)}).`);
  publishChange("competition");
  return getCompetition();
}

function statusLabel(status: Competition["status"]): string {
  if (status === "live") return "en cours";
  if (status === "closed") return "terminée";
  return "préparation";
}

export async function addParticipant(input: {
  name: string;
  email: string;
  school?: string;
}): Promise<Participant> {
  const competition = await getCompetition();
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const school = input.school?.trim() ?? "";
  if (!name || !email.includes("@")) throw new Error("Nom et email valides requis.");
  const id = newId();
  try {
    await sql(
      `insert into participants (id, competition_id, name, email, school, token, short_code)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [id, competition.id, name, email, school, newToken(), newShortCode()],
    );
  } catch {
    throw new Error("Cet email est déjà inscrit.");
  }
  await markReal(competition.id);
  await addActivity(competition.id, `${name} a été inscrit.`);
  publishChange("participants");
  const rows = await sql<Participant>("select * from participants where id = $1", [id]);
  return rows[0];
}

export async function importParticipants(csv: string): Promise<{ added: number; skipped: number }> {
  const lines = csv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  let added = 0;
  let skipped = 0;
  for (const [index, line] of lines.entries()) {
    if (index === 0 && /nom|name|email/i.test(line)) continue;
    const [name, email, school] = splitCsvLine(line);
    if (!name || !email) {
      skipped += 1;
      continue;
    }
    try {
      await addParticipant({ name, email, school });
      added += 1;
    } catch {
      skipped += 1;
    }
  }
  return { added, skipped };
}

function splitCsvLine(line: string): string[] {
  return line.split(/[;,]/).map((part) => part.trim().replace(/^"|"$/g, ""));
}

export async function removeParticipant(id: string): Promise<void> {
  const competition = await getCompetition();
  const rows = await sql<Participant>("select * from participants where id = $1 and competition_id = $2", [
    id,
    competition.id,
  ]);
  if (!rows[0]) throw new Error("Participant introuvable.");
  await sql("delete from validations where participant_id = $1", [id]);
  await sql("delete from participants where id = $1", [id]);
  await addActivity(competition.id, `${rows[0].name} a été retiré de la liste.`);
  publishChange("participants");
}

export async function addProblem(input: { number: number; title: string; points: number }): Promise<Problem> {
  const competition = await getCompetition();
  const number = Number(input.number);
  const title = input.title.trim();
  const points = Number(input.points);
  if (!Number.isInteger(number) || number < 1) throw new Error("Numéro de problème invalide.");
  if (!title) throw new Error("Titre requis.");
  if (!Number.isInteger(points) || points < 1) throw new Error("Les points doivent être un entier positif.");
  const id = newId();
  try {
    await sql(
      `insert into problems (id, competition_id, number, title, points) values ($1, $2, $3, $4, $5)`,
      [id, competition.id, number, title, points],
    );
  } catch {
    throw new Error("Ce numéro de problème existe déjà.");
  }
  await markReal(competition.id);
  await addActivity(competition.id, `Problème ${number} ajouté : ${title} (${points} pt).`);
  publishChange("problems");
  const rows = await sql<Problem>("select * from problems where id = $1", [id]);
  return rows[0];
}

export async function removeProblem(id: string): Promise<void> {
  const competition = await getCompetition();
  const rows = await sql<Problem>("select * from problems where id = $1 and competition_id = $2", [
    id,
    competition.id,
  ]);
  if (!rows[0]) throw new Error("Problème introuvable.");
  await sql("delete from validations where problem_id = $1", [id]);
  await sql("delete from problems where id = $1", [id]);
  await addActivity(competition.id, `Problème ${rows[0].number} retiré.`);
  publishChange("problems");
}

export async function lookupParticipant(raw: string): Promise<{
  participant: Participant;
  solved: number[];
  score: number;
}> {
  const competition = await getCompetition();
  const lookup = normalizeLookup(raw);
  const compact = lookup.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const short = compact.length === 6 ? `${compact.slice(0, 3)}-${compact.slice(3)}` : lookup.toUpperCase();
  const rows = await sql<Participant>(
    `select * from participants
     where competition_id = $1 and (token = $2 or short_code = $3)
     limit 1`,
    [competition.id, lookup, short],
  );
  const participant = rows[0];
  if (!participant) throw new Error("QR code ou code participant inconnu.");
  const solved = await sql<{ number: number; points: number }>(
    `select pr.number, pr.points
     from validations v
     join problems pr on pr.id = v.problem_id
     where v.participant_id = $1
     order by pr.number`,
    [participant.id],
  );
  return {
    participant,
    solved: solved.map((row) => row.number),
    score: solved.reduce((sum, row) => sum + row.points, 0),
  };
}

export async function validateProblem(input: {
  lookup: string;
  problemNumber: number;
  proctorName?: string;
}): Promise<{ participant: Participant; problem: Problem; score: number }> {
  const competition = await getCompetition();
  if (competition.status !== "live") {
    throw new Error("Les validations ne sont ouvertes que pendant la compétition.");
  }
  const { participant } = await lookupParticipant(input.lookup);
  const problems = await sql<Problem>(
    "select * from problems where competition_id = $1 and number = $2",
    [competition.id, input.problemNumber],
  );
  const problem = problems[0];
  if (!problem) throw new Error("Ce numéro de problème n'existe pas.");
  try {
    await sql(
      `insert into validations (id, competition_id, participant_id, problem_id, proctor_name)
       values ($1, $2, $3, $4, $5)`,
      [newId(), competition.id, participant.id, problem.id, input.proctorName?.trim() || "Surveillant"],
    );
  } catch {
    throw new Error(`${participant.name} a déjà le problème ${problem.number}.`);
  }
  const refreshed = await lookupParticipant(participant.token);
  await addActivity(
    competition.id,
    `${participant.name} valide le problème ${problem.number} (+${problem.points}).`,
  );
  publishChange("validation");
  return { participant, problem, score: refreshed.score };
}

export async function revokeValidation(id: string): Promise<void> {
  const competition = await getCompetition();
  const rows = await sql<ValidationRow>(
    `select v.*, p.name as participant_name, pr.number as problem_number, pr.title as problem_title, pr.points
     from validations v
     join participants p on p.id = v.participant_id
     join problems pr on pr.id = v.problem_id
     where v.id = $1 and v.competition_id = $2`,
    [id, competition.id],
  );
  if (!rows[0]) throw new Error("Validation introuvable.");
  await sql("delete from validations where id = $1", [id]);
  await addActivity(
    competition.id,
    `Validation annulée : ${rows[0].participant_name}, problème ${rows[0].problem_number}.`,
  );
  publishChange("validation");
}

export async function listEmails(): Promise<EmailRecord[]> {
  await getCompetition();
  return sql<EmailRecord>("select * from emails order by created_at desc limit 100");
}

export async function sendQrEmails(origin: string): Promise<{ sent: number; preview: number; errors: number }> {
  const snapshot = await getSnapshot();
  let sent = 0;
  let preview = 0;
  let errors = 0;
  for (const participant of snapshot.participants) {
    const badgeUrl = `${origin}/badge/${participant.token}`;
    const qr = await qrDataUrl(participant.token);
    const html = qrEmailHtml({
      competition: snapshot.competition.name,
      name: participant.name,
      shortCode: participant.short_code,
      badgeUrl,
      qr,
    });
    const result = await sendMail({
      competitionId: snapshot.competition.id,
      participantId: participant.id,
      kind: "qr",
      to: participant.email,
      subject: `${snapshot.competition.name} — votre QR code`,
      html,
    });
    if (result.status === "sent") sent += 1;
    else if (result.status === "preview") preview += 1;
    else errors += 1;
  }
  await addActivity(
    snapshot.competition.id,
    `Emails QR préparés pour ${snapshot.participants.length} participant(s).`,
  );
  publishChange("emails");
  return { sent, preview, errors };
}

export async function sendRecapEmails(): Promise<{ sent: number; preview: number; errors: number }> {
  const snapshot = await getSnapshot();
  let sent = 0;
  let preview = 0;
  let errors = 0;
  for (const row of snapshot.leaderboard) {
    const participant = snapshot.participants.find((item) => item.id === row.participant_id);
    if (!participant) continue;
    const rank = snapshot.leaderboard.findIndex((item) => item.participant_id === row.participant_id) + 1;
    const html = recapEmailHtml({
      competition: snapshot.competition.name,
      name: participant.name,
      rank,
      total: snapshot.leaderboard.length,
      score: row.score,
      maxScore: snapshot.stats.max_score,
      problems: snapshot.problems,
      solved: row.problems,
    });
    const result = await sendMail({
      competitionId: snapshot.competition.id,
      participantId: participant.id,
      kind: "recap",
      to: participant.email,
      subject: `${snapshot.competition.name} — merci et récapitulatif`,
      html,
    });
    if (result.status === "sent") sent += 1;
    else if (result.status === "preview") preview += 1;
    else errors += 1;
  }
  await addActivity(snapshot.competition.id, "Emails de remerciement et récapitulatif préparés.");
  publishChange("emails");
  return { sent, preview, errors };
}

export async function exportCsv(): Promise<string> {
  const snapshot = await getSnapshot();
  const header = ["rang", "nom", "email", "etablissement", "score", "problemes_resolus", "detail"];
  const lines = [header.join(",")];
  snapshot.leaderboard.forEach((row, index) => {
    const participant = snapshot.participants.find((item) => item.id === row.participant_id);
    lines.push(
      [
        index + 1,
        csv(row.name),
        csv(participant?.email ?? ""),
        csv(row.school),
        row.score,
        row.solved,
        csv(row.problems.join(" ")),
      ].join(","),
    );
  });
  return lines.join("\n");
}

function csv(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

function toIso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

async function addActivity(competitionId: string, message: string): Promise<void> {
  await sql(`insert into activity (id, competition_id, message) values ($1, $2, $3)`, [
    newId(),
    competitionId,
    message,
  ]);
}

async function markReal(competitionId: string): Promise<void> {
  await sql("update competitions set is_sample = false where id = $1", [competitionId]);
}

function qrEmailHtml(input: {
  competition: string;
  name: string;
  shortCode: string;
  badgeUrl: string;
  qr: string;
}): string {
  return `<!doctype html>
<html lang="fr"><body style="font-family:Georgia,serif;background:#f4efe6;padding:24px;color:#12202b">
  <div style="max-width:560px;margin:auto;background:#fff;padding:28px;border-radius:16px">
    <p style="letter-spacing:.16em;text-transform:uppercase;font-size:12px;color:#9a5b12">Veille de compétition</p>
    <h1 style="margin:0 0 12px">${escapeHtml(input.competition)}</h1>
    <p>Bonjour ${escapeHtml(input.name)},</p>
    <p>Voici votre QR code personnel. Présentez-le au surveillant chaque fois qu'un problème est validé. Ne le partagez pas.</p>
    <p style="text-align:center"><img alt="QR code participant" src="${input.qr}" width="220" height="220" /></p>
    <p style="text-align:center;font-size:22px;letter-spacing:.2em"><strong>${escapeHtml(input.shortCode)}</strong></p>
    <p>Si le QR code ne s'affiche pas, ouvrez votre badge : <a href="${escapeHtml(input.badgeUrl)}">${escapeHtml(input.badgeUrl)}</a></p>
    <p>À demain, et bonne compétition.</p>
  </div>
</body></html>`;
}

function recapEmailHtml(input: {
  competition: string;
  name: string;
  rank: number;
  total: number;
  score: number;
  maxScore: number;
  problems: Problem[];
  solved: number[];
}): string {
  const items = input.problems
    .map((problem) => {
      const ok = input.solved.includes(problem.number);
      return `<li>Problème ${problem.number} — ${escapeHtml(problem.title)} : ${ok ? `validé (+${problem.points})` : "non validé"}</li>`;
    })
    .join("");
  return `<!doctype html>
<html lang="fr"><body style="font-family:Georgia,serif;background:#f4efe6;padding:24px;color:#12202b">
  <div style="max-width:560px;margin:auto;background:#fff;padding:28px;border-radius:16px">
    <p style="letter-spacing:.16em;text-transform:uppercase;font-size:12px;color:#9a5b12">Après la compétition</p>
    <h1 style="margin:0 0 12px">Merci ${escapeHtml(input.name)}</h1>
    <p>Merci d'avoir participé à <strong>${escapeHtml(input.competition)}</strong>.</p>
    <p>Votre résultat : <strong>${input.score} / ${input.maxScore}</strong> points, rang ${input.rank} sur ${input.total}.</p>
    <ul>${items}</ul>
    <p>L'équipe d'organisation.</p>
  </div>
</body></html>`;
}
