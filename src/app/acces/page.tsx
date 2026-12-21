import { Suspense } from "react";
import { StaffAccess } from "@/components/staff-access";

export default function AccessPage() {
  return (
    <Suspense fallback={<p className="p-6">Chargement de l&apos;accès…</p>}>
      <StaffAccess />
    </Suspense>
  );
}
