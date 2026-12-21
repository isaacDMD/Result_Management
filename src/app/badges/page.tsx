import { Suspense } from "react";
import { connection } from "next/server";
import { BadgesPrint } from "@/components/badges-print";
import { SignedOut } from "@/components/signed-out";
import { pageViewer } from "@/lib/auth";
import { getSnapshot } from "@/lib/competition";
import { qrDataUrl } from "@/lib/qr";

export default function BadgesPage() {
  return (
    <Suspense fallback={<p className="p-6">Préparation des badges…</p>}>
      <BadgesContent />
    </Suspense>
  );
}

async function BadgesContent() {
  await connection();
  if (!(await pageViewer())) return <SignedOut />;
  const snapshot = await getSnapshot();
  const items = await Promise.all(
    snapshot.participants.map(async (participant) => ({
      token: participant.token,
      qr: await qrDataUrl(participant.token),
      participant: {
        name: participant.name,
        school: participant.school,
        short_code: participant.short_code,
      },
    })),
  );
  return <BadgesPrint title={snapshot.competition.name} items={items} />;
}
