import { sql } from "@/lib/db";
import { newId, newShortCode, newToken } from "@/lib/ids";
import { CONTEST_PROBLEMS } from "@/lib/problems-catalog";

const SAMPLE_PARTICIPANTS = [
  { last: "KOFFI", first: "Amina", email: "amina.koffi@exemple.iai", phone: "+228 90000001", track: "facile" },
  { last: "MENSAH", first: "Yao", email: "yao.mensah@exemple.iai", phone: "+228 90000002", track: "facile" },
  { last: "DIALLO", first: "Fatou", email: "fatou.diallo@exemple.iai", phone: "+228 90000003", track: "avance" },
  { last: "ADJEI", first: "Kofi", email: "kofi.adjei@exemple.iai", phone: "+228 90000004", track: "facile" },
  { last: "NGUESSAN", first: "Léa", email: "lea.nguessan@exemple.iai", phone: "+228 90000005", track: "avance" },
  { last: "TRAORE", first: "Ibrahim", email: "ibrahim.traore@exemple.iai", phone: "+228 90000006", track: "" },
];

export async function ensureSampleCompetition(): Promise<void> {
  const existing = await sql<{ count: string }>("select count(*)::text as count from competitions");
  if (Number(existing[0]?.count ?? 0) === 0) {
    await insertSampleCompetition();
    return;
  }
  await upgradeSampleContest();
}

export async function resetSampleCompetition(confirm?: string): Promise<void> {
  const rows = await sql<{ is_sample: boolean }>(
    "select is_sample from competitions order by created_at desc limit 1",
  );
  if (rows[0] && !rows[0].is_sample && confirm !== "RECHARGER LA DEMO") {
    throw new Error("La liste réelle est chargée. La démo ne peut plus être rechargée depuis cette session.");
  }
  await sql("delete from emails");
  await sql("delete from activity");
  await sql("delete from validations");
  await sql("delete from participants");
  await sql("delete from problems");
  await sql("delete from competitions");
  await insertSampleCompetition();
}

async function upgradeSampleContest(): Promise<void> {
  const rows = await sql<{ id: string; is_sample: boolean }>(
    "select id, is_sample from competitions order by created_at desc limit 1",
  );
  const competition = rows[0];
  if (!competition?.is_sample) return;
  const problems = await sql<{ count: string }>(
    "select count(*)::text as count from problems where competition_id = $1 and track = 'avance'",
    [competition.id],
  );
  if (Number(problems[0]?.count ?? 0) > 0) return;

  await sql("delete from validations where competition_id = $1", [competition.id]);
  await sql("delete from problems where competition_id = $1", [competition.id]);
  await insertProblems(competition.id);
  await sql(
    `update competitions
     set name = $2, venue = $3, is_sample = true
     where id = $1`,
    [competition.id, "Concours de programmation IAI", "Campus IAI-Togo"],
  );
  await sql(`insert into activity (id, competition_id, message) values ($1, $2, $3)`, [
    newId(),
    competition.id,
    "Épreuves officielles chargées : TC1 Facile et TC2 Intermédiaire à expert.",
  ]);
}

async function insertSampleCompetition(): Promise<void> {
  const competitionId = newId();
  await sql(
    `insert into competitions (id, name, venue, starts_at, status, is_sample)
     values ($1, $2, $3, $4, $5, true)`,
    [
      competitionId,
      "Concours de programmation IAI",
      "Campus IAI-Togo",
      "2026-12-21T08:00:00.000Z",
      "draft",
    ],
  );

  await insertProblems(competitionId);

  for (const [index, participant] of SAMPLE_PARTICIPANTS.entries()) {
    const name = `${participant.first} ${participant.last}`;
    await sql(
      `insert into participants (
         id, competition_id, name, last_name, first_name, email, phone, school,
         registered_at, rules_accepted, track, token, short_code
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        newId(),
        competitionId,
        name,
        participant.last,
        participant.first,
        participant.email,
        participant.phone,
        "IAI-Togo",
        new Date(Date.UTC(2026, 11, 17, 12, index)).toISOString(),
        true,
        participant.track,
        newToken(),
        newShortCode(),
      ],
    );
  }

  await sql(`insert into activity (id, competition_id, message) values ($1, $2, $3)`, [
    newId(),
    competitionId,
    "Session d'exemple chargée. Importez la liste d'inscription pour remplacer ces participants fictifs.",
  ]);
}

async function insertProblems(competitionId: string): Promise<void> {
  for (const problem of CONTEST_PROBLEMS) {
    await sql(
      `insert into problems (id, competition_id, track, level, number, title, points, statement)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        newId(),
        competitionId,
        problem.track,
        problem.level,
        problem.number,
        problem.title,
        problem.points,
        problem.statement,
      ],
    );
  }
}
