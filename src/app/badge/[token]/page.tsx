import { Suspense } from "react";
import { connection } from "next/server";
import { BadgeApp } from "@/components/badge-app";
import { getSnapshot, lookupParticipant } from "@/lib/competition";
import { qrDataUrl } from "@/lib/qr";

export default function BadgePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<p className="p-6">Chargement du badge…</p>}>
      <BadgeContent params={params} />
    </Suspense>
  );
}

async function BadgeContent({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const result = await loadBadge(token);
  return <BadgeApp initial={result.initial} error={result.error} />;
}

async function loadBadge(token: string) {
  try {
    const lookup = await lookupParticipant(token);
    const snapshot = await getSnapshot();
    const qr = await qrDataUrl(lookup.participant.token);
    return {
      error: null,
      initial: {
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
        max_score:
          lookup.participant.track === "avance" ? snapshot.stats.max_avance : snapshot.stats.max_facile,
      },
    };
  } catch (error) {
    return {
      initial: null,
      error: error instanceof Error ? error.message : "Badge introuvable",
    };
  }
}
