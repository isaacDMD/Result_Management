import { getSnapshot, lookupParticipant } from "@/lib/competition";
import { qrDataUrl } from "@/lib/qr";

export type BadgeView = {
  competition: string;
  venue: string;
  participant: { name: string; school: string; short_code: string; track?: string };
  qr: string;
  solved: number[];
  problems: Array<{ number: number; title: string; points: number; solved: boolean }>;
  score: number;
  max_score: number;
};

export async function loadBadgeView(token: string): Promise<BadgeView> {
  const lookup = await lookupParticipant(token);
  const snapshot = await getSnapshot();
  const qr = await qrDataUrl(lookup.participant.token);
  return {
    competition: snapshot.competition.name,
    venue: snapshot.competition.venue,
    participant: {
      name: lookup.participant.name,
      school: lookup.participant.school,
      short_code: lookup.participant.short_code,
      track: lookup.participant.track,
    },
    qr,
    solved: lookup.solved,
    problems: snapshot.problems
      .filter((problem) => problem.track === lookup.participant.track)
      .map((problem) => ({
        number: problem.number,
        title: problem.title,
        points: problem.points,
        solved: lookup.solved.includes(problem.number),
      })),
    score: lookup.score,
    max_score: lookup.participant.track === "avance" ? snapshot.stats.max_avance : snapshot.stats.max_facile,
  };
}
