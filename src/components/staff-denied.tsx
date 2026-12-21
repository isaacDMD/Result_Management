import Link from "next/link";
import { AppShell } from "@/components/app-shell";

export function StaffDenied({ message }: { message: string }) {
  return (
    <AppShell current="">
      <div className="rounded-3xl border border-[#e2d4bc] bg-white/85 p-6">
        <h1 className="font-heading text-3xl">Accès réservé</h1>
        <p className="mt-3 text-sm leading-6 text-[#4d5c66]">{message}</p>
        <Link href="/classement" className="mt-4 inline-flex text-sm underline">
          Voir le classement
        </Link>
      </div>
    </AppShell>
  );
}
