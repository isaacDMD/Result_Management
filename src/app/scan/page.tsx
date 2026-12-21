import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ScanApp } from "@/components/scan-app";
import { pageStaff } from "@/lib/auth";
import { getSnapshot } from "@/lib/competition";

export default function ScanPage() {
  return (
    <Suspense fallback={<p className="p-6">Chargement du scanner…</p>}>
      <ScanContent />
    </Suspense>
  );
}

async function ScanContent() {
  await connection();
  const staff = await pageStaff();
  if (!staff) redirect("/acces?next=/scan");
  const snapshot = await getSnapshot();
  return <ScanApp problems={snapshot.problems} status={snapshot.competition.status} proctorName={staff.name} />;
}
