import { Suspense } from "react";
import { connection } from "next/server";
import { HomeApp } from "@/components/home-app";
import { getSnapshot } from "@/lib/competition";

export default function HomePage() {
  return (
    <Suspense fallback={<p className="p-6">Chargement de la session…</p>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  await connection();
  const snapshot = await getSnapshot();
  return (
    <HomeApp
      initial={{
        competition: {
          name: snapshot.competition.name,
          venue: snapshot.competition.venue,
          status: snapshot.competition.status,
          is_sample: snapshot.competition.is_sample,
        },
        stats: {
          participants: snapshot.stats.participants,
          unassigned: snapshot.stats.unassigned,
          facile: snapshot.stats.facile,
          avance: snapshot.stats.avance,
        },
      }}
    />
  );
}
