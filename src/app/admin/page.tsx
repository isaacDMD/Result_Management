import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminApp } from "@/components/admin-app";
import { StaffDenied } from "@/components/staff-denied";
import { pageStaff } from "@/lib/auth";
import { getSnapshot, listEmails } from "@/lib/competition";
import { mailMode } from "@/lib/mail";
import { listStaff } from "@/lib/staff";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-6">Chargement de l&apos;organisation…</p>}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  await connection();
  const staff = await pageStaff();
  if (!staff) redirect("/acces?next=/admin");
  if (staff.role !== "admin") {
    return <StaffDenied message="Les surveillants peuvent seulement attribuer des notes." />;
  }
  const snapshot = await getSnapshot();
  const emails = await listEmails();
  return (
    <AdminApp
      initial={{ ...snapshot, mail_mode: mailMode() }}
      initialEmails={emails}
      initialStaff={await listStaff()}
      currentStaffId={staff.id}
    />
  );
}
