import { Suspense } from "react";
import { connection } from "next/server";
import { HomeApp } from "@/components/home-app";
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
  const snapshot = await getSnapshot();
  return <HomeApp initial={{ ...snapshot, mail_mode: mailMode() }} />;
}
