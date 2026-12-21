import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { BadgesPrint } from "@/components/badges-print";
import { StaffDenied } from "@/components/staff-denied";
import { pageStaff } from "@/lib/auth";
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
  const staff = await pageStaff();
  if (!staff) redirect("/acces?next=/badges");
  if (staff.role !== "admin") {
    return <StaffDenied message="L'impression de tous les badges est réservée à l'administration." />;
  }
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
