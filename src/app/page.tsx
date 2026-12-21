import { Suspense } from "react";
import { connection } from "next/server";
import { HomeApp } from "@/components/home-app";
import { SignedOut } from "@/components/signed-out";
import { pageViewer } from "@/lib/auth";
import { getSnapshot } from "@/lib/competition";
import { mailMode } from "@/lib/mail";

export default function HomePage() {
  return (
    <Suspense fallback={<p className="p-6">Chargement de la session…</p>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  await connection();
  if (!(await pageViewer())) return <SignedOut />;
  const snapshot = await getSnapshot();
  return <HomeApp initial={{ ...snapshot, mail_mode: mailMode() }} />;
}
