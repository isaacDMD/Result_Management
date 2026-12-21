"use client";

import { useCallback, useState } from "react";
import { AppShell, RoleCard } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLive } from "@/hooks/use-live";
import { api } from "@/lib/client";

type HomeData = {
  competition: { name: string; venue: string; status: string; is_sample: boolean };
  stats: { participants: number; unassigned: number; facile: number; avance: number };
};

export function HomeApp({ initial }: { initial: HomeData }) {
  const [data, setData] = useState<HomeData>(initial);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const board = await api<HomeData>("/api/leaderboard");
      setData({ competition: board.competition, stats: board.stats });
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Chargement impossible");
    }
  }, []);

  useLive(load);

  return (
    <AppShell current="/">
      <section className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-[2rem] bg-[#12202b] p-6 text-[#f7f1e6] sm:p-8">
          <p className="text-xs tracking-[0.22em] text-[#f3c56b] uppercase">Concours IAI</p>
          <h1 className="mt-3 font-heading text-4xl leading-tight sm:text-5xl">
            Classement, badge, problèmes résolus.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[#d5dee4] sm:text-base">
            Chaque participant ouvre Mon badge avec son nom de famille, ou son nom et son prénom, et son email
            d&apos;inscription. Le classement montre le niveau, le score et les problèmes validés. Les notes sont
            attribuées uniquement par un surveillant.
          </p>
          {data.competition.is_sample ? (
            <p className="mt-5 inline-flex rounded-full bg-[#f3c56b] px-3 py-1 text-xs font-medium text-[#12202b]">
              Données d&apos;exemple — session de démonstration
            </p>
          ) : null}
        </div>
        <Card className="border-[#e2d4bc] bg-white/80">
          <CardHeader>
            <CardTitle>État de la session</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {error ? <p className="text-destructive">{error}</p> : null}
            <p className="font-heading text-2xl">{data.competition.name}</p>
            <p className="text-muted-foreground">{data.competition.venue}</p>
            <Badge variant="secondary">{statusLabel(data.competition.status)}</Badge>
            <dl className="grid grid-cols-2 gap-3 pt-2">
              <Stat label="Participants" value={data.stats.participants} />
              <Stat label="Sans groupe" value={data.stats.unassigned} />
              <Stat label="TC1 Facile" value={data.stats.facile} />
              <Stat label="TC2 Intermédiaire à expert" value={data.stats.avance} />
            </dl>
          </CardContent>
        </Card>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <RoleCard
          href="/classement"
          icon="board"
          title="Classement"
          text="Voir le niveau, le rang, le score et les problèmes résolus de chaque groupe."
        />
        <RoleCard
          href="/mon-badge"
          icon="board"
          title="Mon badge"
          text="Entrez votre nom de famille et votre email. Après vérification, votre QR code, votre score et vos problèmes validés s'affichent."
        />
        <RoleCard
          href="/acces"
          icon="admin"
          title="Accès staff"
          text="Les administrateurs gèrent la compétition. Les surveillants attribuent seulement les notes."
        />
      </section>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-[#f7f1e6] px-3 py-2">
      <dt className="text-xs text-[#5c6b75]">{label}</dt>
      <dd className="font-heading text-2xl">{value}</dd>
    </div>
  );
}

function statusLabel(status: string) {
  if (status === "live") return "En cours";
  if (status === "closed") return "Terminée";
  return "Préparation";
}
