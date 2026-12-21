import { sql } from "@/lib/db";
import { newId, newShortCode, newToken } from "@/lib/ids";

const SAMPLE_PARTICIPANTS = [
  { name: "Amina Koffi", email: "amina.koffi@exemple.iai", school: "IAI-Togo" },
  { name: "Yao Mensah", email: "yao.mensah@exemple.iai", school: "IAI-Togo" },
  { name: "Fatou Diallo", email: "fatou.diallo@exemple.iai", school: "IAI-Cameroun" },
  { name: "Kofi Adjei", email: "kofi.adjei@exemple.iai", school: "IAI-Togo" },
  { name: "Léa N'Guessan", email: "lea.nguessan@exemple.iai", school: "IAI-Togo" },
  { name: "Ibrahim Traoré", email: "ibrahim.traore@exemple.iai", school: "IAI-Cameroun" },
  { name: "Chantal Mbarga", email: "chantal.mbarga@exemple.iai", school: "IAI-Cameroun" },
  { name: "Marc Dossou", email: "marc.dossou@exemple.iai", school: "IAI-Togo" },
];

const SAMPLE_PROBLEMS = [
  { number: 1, title: "Somme de deux entiers", points: 1 },
  { number: 2, title: "Palindrome", points: 1 },
  { number: 3, title: "Plus longue sous-séquence", points: 2 },
  { number: 4, title: "Plus court chemin", points: 2 },
  { number: 5, title: "Programmation dynamique", points: 3 },
  { number: 6, title: "Défi final", points: 3 },
];

const SAMPLE_SOLVES: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 1],
  [1, 2],
  [2, 1],
  [2, 4],
  [3, 1],
  [4, 1],
  [4, 2],
  [4, 5],
  [5, 2],
  [6, 1],
  [7, 3],
];

export async function ensureSampleCompetition(): Promise<void> {
  const existing = await sql<{ count: string }>("select count(*)::text as count from competitions");
  if (Number(existing[0]?.count ?? 0) > 0) return;
  await insertSampleCompetition();
}

export async function resetSampleCompetition(): Promise<void> {
  await sql("delete from emails");
  await sql("delete from activity");
  await sql("delete from validations");
  await sql("delete from participants");
  await sql("delete from problems");
  await sql("delete from competitions");
  await insertSampleCompetition();
}

async function insertSampleCompetition(): Promise<void> {
  const competitionId = newId();
  await sql(
    `insert into competitions (id, name, venue, starts_at, status, is_sample)
     values ($1, $2, $3, $4, $5, true)`,
    [
      competitionId,
      "Concours d'algorithmique IAI",
      "Campus IAI — salle de compétition",
      new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      "live",
    ],
  );

  const problemIds = new Map<number, string>();
  for (const problem of SAMPLE_PROBLEMS) {
    const id = newId();
    problemIds.set(problem.number, id);
    await sql(
      `insert into problems (id, competition_id, number, title, points) values ($1, $2, $3, $4, $5)`,
      [id, competitionId, problem.number, problem.title, problem.points],
    );
  }

  const participantIds: string[] = [];
  for (const participant of SAMPLE_PARTICIPANTS) {
    const id = newId();
    participantIds.push(id);
    await sql(
      `insert into participants (id, competition_id, name, email, school, token, short_code)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [id, competitionId, participant.name, participant.email, participant.school, newToken(), newShortCode()],
    );
  }

  for (const [participantIndex, problemNumber] of SAMPLE_SOLVES) {
    await sql(
      `insert into validations (id, competition_id, participant_id, problem_id, proctor_name)
       values ($1, $2, $3, $4, $5)`,
      [newId(), competitionId, participantIds[participantIndex], problemIds.get(problemNumber), "Jury démo"],
    );
  }

  await sql(`insert into activity (id, competition_id, message) values ($1, $2, $3)`, [
    newId(),
    competitionId,
    "Session d'exemple chargée. Les participants, QR codes et scores sont fictifs.",
  ]);
}
