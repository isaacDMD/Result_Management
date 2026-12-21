"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeApp, type BadgeData } from "@/components/badge-app";
import { useLive } from "@/hooks/use-live";
import { api } from "@/lib/client";

export function MyBadge({ initial }: { initial: BadgeData }) {
  const router = useRouter();
  const [data, setData] = useState(initial);

  const load = useCallback(async () => {
    try {
      setData(await api<BadgeData>("/api/badge/mine"));
    } catch {
      router.replace("/mon-badge");
      router.refresh();
    }
  }, [router]);

  useLive(load);

  return (
    <BadgeApp
      initial={data}
      error={null}
      onClose={() =>
        void api("/api/badge/claim", { method: "DELETE" }).then(() => {
          router.replace("/mon-badge");
          router.refresh();
        })
      }
    />
  );
}
