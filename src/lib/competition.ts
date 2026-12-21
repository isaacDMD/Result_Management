import { sql } from "@/lib/db";
import { publishChange } from "@/lib/events";
import { escapeHtml } from "@/lib/html";
import { newId, newShortCode, newToken, normalizeLookup } from "@/lib/ids";
import { sendMail } from "@/lib/mail";
import { qrDataUrl, qrPng } from "@/lib/qr";
import { ensureSampleCompetition } from "@/lib/seed";
import { trackFromGroup, trackLabel } from "@/lib/tracks";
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
  problem_track: string;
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
    sql<Problem>(
      `select * from problems where competition_id = $1
       order by case track when 'facile' then 0 when 'avance' then 1 else 2 end, number`,
      [competition.id],
    ),
    sql<Participant>(
      "select * from participants where competition_id = $1 order by registered_at nulls last, last_name, first_name",
      [competition.id],
    ),
    sql<ValidationRow>(
      `select v.*, p.name as participant_name, pr.number as problem_number, pr.title as problem_title,
              pr.track as problem_track, pr.points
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

  const leaderboard = buildLeaderboard(participants, validations);
  const maxFacile = problems.filter((problem) => problem.track === "facile").reduce((sum, problem) => sum + problem.points, 0);
  const maxAvance = problems.filter((problem) => problem.track === "avance").reduce((sum, problem) => sum + problem.points, 0);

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
      max_score: Math.max(maxFacile, maxAvance),
      unassigned: participants.filter((participant) => !participant.track).length,
      facile: participants.filter((participant) => participant.track === "facile").length,
      avance: participants.filter((participant) => participant.track === "avance").length,
      max_facile: maxFacile,
      max_avance: maxAvance,
    },
  };
}

function buildLeaderboard(
  participants: Participant[],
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
        track: participant.track,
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
  name?: string;
  last_name?: string;
  first_name?: string;
  email: string;
  phone?: string;
  school?: string;
  registered_at?: string | null;
  rules_accepted?: boolean;
  track?: string;
}): Promise<Participant> {
  const competition = await getCompetition();
  const lastName = (input.last_name ?? "").trim();
  const firstName = (input.first_name ?? "").trim();
  const name = (input.name ?? `${firstName} ${lastName}`).trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone?.trim() ?? "";
  const school = input.school?.trim() ?? "";
  const track = input.track === "facile" || input.track === "avance" ? input.track : trackFromGroup(input.track ?? "");
  if (!name || !email.includes("@")) throw new Error("Nom et email requis.");
  const id = newId();
  try {
    await sql(
      `insert into participants (
         id, competition_id, name, last_name, first_name, email, phone, school,
         registered_at, rules_accepted, track, token, short_code
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        id,
        competition.id,
        name,
        lastName || name,
        firstName,
        email,
        phone,
        school,
        input.registered_at ?? new Date().toISOString(),
        input.rules_accepted ?? true,
        track,
        newToken(),
        newShortCode(),
      ],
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

export async function assignTrack(id: string, track: string): Promise<void> {
  await updateParticipant(id, { track });
}

export async function updateParticipant(
  id: string,
  input: {
    last_name?: string;
    first_name?: string;
    email?: string;
    phone?: string;
    track?: string;
  },
): Promise<void> {
  const competition = await getCompetition();
  const rows = await sql<Participant>("select * from participants where id = $1 and competition_id = $2", [
    id,
    competition.id,
  ]);
  const current = rows[0];
  if (!current) throw new Error("Participant introuvable.");

  const lastName = input.last_name === undefined ? current.last_name : input.last_name.trim();
  const firstName = input.first_name === undefined ? current.first_name : input.first_name.trim();
  const email = input.email === undefined ? current.email : input.email.trim().toLowerCase();
  const phone = input.phone === undefined ? current.phone : input.phone.trim();
  const track = input.track === undefined ? current.track : input.track;
  if (track !== "facile" && track !== "avance" && track !== "") {
    throw new Error("Groupe invalide.");
  }
  if (!lastName) throw new Error("Le nom est requis.");
  if (!email.includes("@")) throw new Error("Email invalide.");
  const name = `${firstName} ${lastName}`.trim();

  try {
    await sql(
      `update participants
       set last_name = $2, first_name = $3, name = $4, email = $5, phone = $6, track = $7
       where id = $1`,
      [id, lastName, firstName, name, email, phone, track],
    );
  } catch {
    throw new Error("Cet email est déjà inscrit.");
  }

  if (track !== current.track) {
    await addActivity(
      competition.id,
      track ? `${name} est placé en ${trackLabel(track)}.` : `${name} n'a plus de groupe.`,
    );
  } else if (name !== current.name || email !== current.email || phone !== current.phone) {
    await addActivity(competition.id, `Fiche corrigée : ${name}.`);
  }
  publishChange("participants");
}

export async function importParticipants(csv: string): Promise<{ added: number; skipped: number }> {
  const competition = await getCompetition();
  if (competition.is_sample) {
    await sql("delete from validations where competition_id = $1", [competition.id]);
    await sql("delete from participants where competition_id = $1", [competition.id]);
    await sql("delete from emails where competition_id = $1", [competition.id]);
    await addActivity(competition.id, "Participants d'exemple retirés avant l'import de la liste d'inscription.");
  }
  const lines = csv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  let added = 0;
  let skipped = 0;
  for (const [index, line] of lines.entries()) {
    if (index === 0 && /nom|name|email|prénom|prenom/i.test(line)) continue;
    const parsed = parseRegistrationLine(line);
    if (!parsed) {
      skipped += 1;
      continue;
    }
    try {
      await addParticipant(parsed);
      added += 1;
    } catch {
      skipped += 1;
    }
  }
  return { added, skipped };
}

function splitCsvLine(line: string): string[] {
  if (line.includes("\t")) return line.split("\t").map((part) => part.trim());
  return line.split(/[;,]/).map((part) => part.trim().replace(/^"|"$/g, ""));
}

function parseRegistrationLine(line: string): {
  last_name: string;
  first_name: string;
  email: string;
  phone: string;
  registered_at: string | null;
  rules_accepted: boolean;
  track: string;
} | null {
  const parts = splitCsvLine(line);
  if (parts.length >= 5 && parts[3]?.includes("@")) {
    return {
      registered_at: parseRegisteredAt(parts[0]),
      ...splitPerson(parts[1] ?? "", parts[2] ?? ""),
      email: parts[3] ?? "",
      phone: parts[4] ?? "",
      rules_accepted: /accepte/i.test(parts[5] ?? "accepte"),
      track: trackFromGroup(parts[6] ?? ""),
    };
  }
  if (parts.length >= 3 && parts[2]?.includes("@")) {
    return {
      registered_at: null,
      ...splitPerson(parts[0] ?? "", parts[1] ?? ""),
      email: parts[2] ?? "",
      phone: parts[3] ?? "",
      rules_accepted: true,
      track: trackFromGroup(parts[4] ?? ""),
    };
  }
  return null;
}

function splitPerson(first: string, second: string): { last_name: string; first_name: string } {
  const firstIsGivenName = first !== first.toUpperCase() && second === second.toUpperCase() && second.length > 1;
  if (firstIsGivenName) return { last_name: second, first_name: first };
  return { last_name: first, first_name: second };
}

function parseRegisteredAt(value: string): string | null {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!match) return null;
  const [, day, month, year, hour = "00", minute = "00", second = "00"] = match;
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second))).toISOString();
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

export async function addProblem(input: {
  number: number;
  title: string;
  points: number;
  track?: string;
  level?: string;
  statement?: string;
}): Promise<Problem> {
  const competition = await getCompetition();
  const number = Number(input.number);
  const title = input.title.trim();
  const points = Number(input.points);
  const track = input.track === "avance" ? "avance" : "facile";
  if (!Number.isInteger(number) || number < 1) throw new Error("Numéro de problème invalide.");
  if (!title) throw new Error("Titre requis.");
  if (!Number.isInteger(points) || points < 1) throw new Error("Les points doivent être un entier positif.");
  const id = newId();
  try {
    await sql(
      `insert into problems (id, competition_id, track, level, number, title, points, statement)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, competition.id, track, input.level?.trim() || "", number, title, points, input.statement?.trim() || ""],
    );
  } catch {
    throw new Error("Ce numéro de problème existe déjà dans ce groupe.");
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

export async function findParticipantBadge(name: string, email: string): Promise<string> {
  const competition = await getCompetition();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = normalizePerson(name);
  if (!normalizedEmail.includes("@") || normalizedName.length < 2) {
    throw new Error("Nom ou email incorrect.");
  }
  const rows = await sql<Participant>(
    "select * from participants where competition_id = $1 and lower(email) = $2 limit 1",
    [competition.id, normalizedEmail],
  );
  const participant = rows[0];
  if (!participant || !nameMatches(participant, normalizedName)) {
    throw new Error("Nom ou email incorrect.");
  }
  return participant.token;
}

function nameMatches(participant: Participant, normalizedName: string): boolean {
  const last = normalizePerson(participant.last_name);
  const first = normalizePerson(participant.first_name);
  const full = normalizePerson(participant.name);
  const accepted = [last, full, `${first} ${last}`.trim(), `${last} ${first}`.trim()].filter(
    (value) => value.length >= 2,
  );
  return accepted.includes(normalizedName);
}

export function emailLooksDeliverable(email: string): boolean {
  const value = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && !value.endsWith(".cim");
}

function normalizePerson(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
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
  if (participant.track !== "facile" && participant.track !== "avance") {
    throw new Error(`${participant.name} n'a pas encore de groupe TC1 ou TC2.`);
  }
  const problems = await sql<Problem>(
    "select * from problems where competition_id = $1 and track = $2 and number = $3",
    [competition.id, participant.track, input.problemNumber],
  );
  const problem = problems[0];
  if (!problem) throw new Error("Ce numéro de problème n'existe pas dans le groupe du participant.");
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
    `${participant.name} valide ${trackLabel(participant.track)} · problème ${problem.number} (+${problem.points}).`,
  );
  publishChange("validation");
  return { participant, problem, score: refreshed.score };
}

export async function revokeValidation(id: string): Promise<void> {
  const competition = await getCompetition();
  const rows = await sql<ValidationRow>(
    `select v.*, p.name as participant_name, pr.number as problem_number, pr.title as problem_title,
            pr.track as problem_track, pr.points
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

export async function sendQrEmails(
  origin: string,
  options: { testTo?: string; participantId?: string } = {},
): Promise<{ sent: number; preview: number; errors: number }> {
  const snapshot = await getSnapshot();
  let sent = 0;
  let preview = 0;
  let errors = 0;
  const badgeUrl = `${origin}/mon-badge`;
  const { testTo, participantId } = options;
  let participants = snapshot.participants;
  if (participantId) {
    participants = participants.filter((participant) => participant.id === participantId);
    if (participants.length === 0) throw new Error("Participant introuvable.");
  } else if (testTo) {
    participants = participants.slice(0, 1);
    if (participants.length === 0) throw new Error("Aucun participant pour construire le badge de test.");
  }
  for (const participant of participants) {
    if (!testTo && !emailLooksDeliverable(participant.email)) {
      if (participantId) throw new Error(`Email invalide pour ${participant.name}.`);
      errors += 1;
      continue;
    }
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
      to: testTo ?? participant.email,
      subject: `${testTo ? "[TEST] " : ""}${snapshot.competition.name} — votre badge`,
      html,
      sendHtml: qrEmailHtml({
        competition: snapshot.competition.name,
        name: participant.name,
        shortCode: participant.short_code,
        badgeUrl,
        qr: "cid:participant-qr",
      }),
      attachments: [{ filename: "qr-code.png", content: await qrPng(participant.token), cid: "participant-qr" }],
    });
    if (result.status === "sent") sent += 1;
    else if (result.status === "preview") preview += 1;
    else errors += 1;
  }
  await addActivity(
    snapshot.competition.id,
    testTo
      ? `Email de badge de test envoyé à ${testTo}.`
      : participantId
        ? `Badge envoyé à ${participants[0]?.name ?? "un participant"}.`
        : `Emails de badge préparés pour ${snapshot.participants.length} participant(s).`,
  );
  publishChange("emails");
  return { sent, preview, errors };
}

export async function sendRecapEmails(
  options: { testTo?: string; participantId?: string } = {},
): Promise<{ sent: number; preview: number; errors: number }> {
  const snapshot = await getSnapshot();
  let sent = 0;
  let preview = 0;
  let errors = 0;
  const { testTo, participantId } = options;
  let rows = snapshot.leaderboard;
  if (participantId) {
    rows = rows.filter((row) => row.participant_id === participantId);
    if (rows.length === 0) throw new Error("Participant introuvable.");
  } else if (testTo) {
    rows = rows.slice(0, 1);
    if (rows.length === 0) throw new Error("Aucun participant pour construire le récapitulatif de test.");
  }
  for (const row of rows) {
    const participant = snapshot.participants.find((item) => item.id === row.participant_id);
    if (!participant) continue;
    if (!testTo && !emailLooksDeliverable(participant.email)) {
      if (participantId) throw new Error(`Email invalide pour ${participant.name}.`);
      errors += 1;
      continue;
    }
    const trackRows = snapshot.leaderboard.filter((item) => item.track === participant.track);
    const rank = trackRows.findIndex((item) => item.participant_id === row.participant_id) + 1;
    const trackProblems = snapshot.problems.filter((problem) => problem.track === participant.track);
    const maxScore = trackProblems.reduce((sum, problem) => sum + problem.points, 0);
    const html = recapEmailHtml({
      competition: snapshot.competition.name,
      name: participant.name,
      rank: rank || trackRows.length,
      total: trackRows.length,
      score: row.score,
      maxScore,
      problems: trackProblems,
      solved: row.problems,
    });
    const result = await sendMail({
      competitionId: snapshot.competition.id,
      participantId: participant.id,
      kind: "recap",
      to: testTo ?? participant.email,
      subject: `${testTo ? "[TEST] " : ""}${snapshot.competition.name} — merci et récapitulatif`,
      html,
    });
    if (result.status === "sent") sent += 1;
    else if (result.status === "preview") preview += 1;
    else errors += 1;
  }
  await addActivity(
    snapshot.competition.id,
    testTo
      ? `Récapitulatif de test envoyé à ${testTo}.`
      : participantId
        ? `Récapitulatif envoyé à ${snapshot.participants.find((item) => item.id === participantId)?.name ?? "un participant"}.`
        : "Emails de remerciement et récapitulatif préparés.",
  );
  publishChange("emails");
  return { sent, preview, errors };
}

export async function exportCsv(): Promise<string> {
  const snapshot = await getSnapshot();
  const header = ["groupe", "rang", "nom", "prenom", "email", "telephone", "score", "problemes_resolus", "detail"];
  const lines = [header.join(",")];
  for (const track of ["facile", "avance", ""]) {
    const rows = snapshot.leaderboard.filter((row) => row.track === track);
    rows.forEach((row, index) => {
      const participant = snapshot.participants.find((item) => item.id === row.participant_id);
      lines.push(
        [
          csv(trackLabel(track)),
          index + 1,
          csv(participant?.last_name ?? row.name),
          csv(participant?.first_name ?? ""),
          csv(participant?.email ?? ""),
          csv(participant?.phone ?? ""),
          row.score,
          row.solved,
          csv(row.problems.join(" ")),
        ].join(","),
      );
    });
  }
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
    <p style="letter-spacing:.16em;text-transform:uppercase;font-size:12px;color:#9a5b12">Votre badge</p>
    <h1 style="margin:0 0 12px">${escapeHtml(input.competition)}</h1>
    <p>Bonjour ${escapeHtml(input.name)},</p>
    <p>Ouvrez <a href="${escapeHtml(input.badgeUrl)}">Mon badge</a> avec le nom et l'email de votre inscription. Votre QR code, votre score et vos problèmes validés s'affichent après cette vérification.</p>
    <p>Le jour de la compétition, présentez ce QR code au surveillant chaque fois qu'un problème est validé. Ne le partagez pas.</p>
    <p style="text-align:center"><img alt="QR code participant" src="${input.qr}" width="220" height="220" /></p>
    <p style="text-align:center;font-size:22px;letter-spacing:.2em"><strong>${escapeHtml(input.shortCode)}</strong></p>
    <p>Si le QR code ne s'affiche pas, le code court ci-dessus suffit au surveillant.</p>
    <p>Bonne compétition.</p>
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
