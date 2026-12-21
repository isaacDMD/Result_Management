import { Suspense } from "react";
import { connection } from "next/server";
import { AdminApp } from "@/components/admin-app";
import { getSnapshot, listEmails } from "@/lib/competition";
import { mailMode } from "@/lib/mail";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-6">Chargement de l&apos;organisation…</p>}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  await connection();
  const snapshot = await getSnapshot();
  const emails = await listEmails();
  return <AdminApp initial={{ ...snapshot, mail_mode: mailMode() }} initialEmails={emails} />;
}
