import { Suspense } from "react";
import { connection } from "next/server";
import { ScanApp } from "@/components/scan-app";
import { SignedOut } from "@/components/signed-out";
import { pageViewer } from "@/lib/auth";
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
  if (!(await pageViewer())) return <SignedOut />;
  const snapshot = await getSnapshot();
  return <ScanApp problems={snapshot.problems} status={snapshot.competition.status} />;
}
