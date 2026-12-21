import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { BadgeClaim } from "@/components/badge-claim";
import { MyBadge } from "@/components/my-badge";
import { badgeCookieName } from "@/lib/badge-session";
import { loadBadgeView, type BadgeView } from "@/lib/badge-view";

export default function MyBadgePage() {
  return (
    <Suspense fallback={<p className="p-6">Chargement du badge…</p>}>
      <MyBadgeContent />
    </Suspense>
  );
}

async function MyBadgeContent() {
  await connection();
  const token = (await cookies()).get(badgeCookieName())?.value;
  if (!token) return <BadgeClaim />;
  const badge = await readOwnBadge(token);
  if (!badge) return <BadgeClaim />;
  return <MyBadge initial={badge} />;
}

async function readOwnBadge(token: string): Promise<BadgeView | null> {
  try {
    return await loadBadgeView(token);
  } catch {
    return null;
  }
}
