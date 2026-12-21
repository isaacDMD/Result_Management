import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { BadgeApp } from "@/components/badge-app";
import { pageStaff } from "@/lib/auth";
import { loadBadgeView, type BadgeView } from "@/lib/badge-view";

export default function BadgePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<p className="p-6">Chargement du badge…</p>}>
      <BadgeContent params={params} />
    </Suspense>
  );
}

async function BadgeContent({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const staff = await pageStaff();
  if (!staff || staff.role !== "admin") redirect("/mon-badge");
  const { token } = await params;
  const result = await readAdminBadge(token);
  return <BadgeApp initial={result.initial} error={result.error} adminView />;
}

async function readAdminBadge(token: string): Promise<{ initial: BadgeView | null; error: string | null }> {
  try {
    return { initial: await loadBadgeView(token), error: null };
  } catch (error) {
    return { initial: null, error: error instanceof Error ? error.message : "Badge introuvable" };
  }
}
