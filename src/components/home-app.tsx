"use client";

import { useCallback, useState } from "react";
import { AppShell, RoleCard } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLive } from "@/hooks/use-live";
import { api } from "@/lib/client";
import type { Snapshot } from "@/lib/types";

type HomeSnapshot = Snapshot & { mail_mode: "smtp" | "preview" };

export function HomeApp({ initial }: { initial: HomeSnapshot }) {
  const [data, setData] = useState<HomeSnapshot>(initial);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<HomeSnapshot>("/api/snapshot"));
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
          <p className="text-xs tracking-[0.22em] text-[#f3c56b] uppercase">Système de résultats</p>
          <h1 className="mt-3 font-heading text-4xl leading-tight sm:text-5xl">
            Scanner, valider, classer. Sans fichier Excel.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[#d5dee4] sm:text-base">
            La veille, chaque participant reçoit un QR code unique. En salle, le surveillant scanne
            ce code, indique le problème validé, et le point est attribué tout de suite. Le
            classement se met à jour en direct, même hors du réseau de l&apos;IAI.
          </p>
          {data?.competition.is_sample ? (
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
            {data ? (
              <>
                <p className="font-heading text-2xl">{data.competition.name}</p>
                <p className="text-muted-foreground">{data.competition.venue}</p>
                <Badge variant="secondary">{statusLabel(data.competition.status)}</Badge>
                <dl className="grid grid-cols-2 gap-3 pt-2">
                  <Stat label="Participants" value={data.stats.participants} />
                  <Stat label="Sans groupe" value={data.stats.unassigned} />
                  <Stat label="TC1 Facile" value={data.stats.facile} />
                  <Stat label="TC2 Intermédiaire à expert" value={data.stats.avance} />
                </dl>
              </>
            ) : null}
          </CardContent>
        </Card>
      </section>

      <ol className="mt-6 grid gap-3 md:grid-cols-4">
        {[
          ["1", "Inscriptions", "Importer la liste : nom, prénom, email, téléphone, règlement, groupe."],
          ["2", "Groupes", "TC1 passe les épreuves faciles. TC2 passe de l'intermédiaire à l'expert."],
          ["3", "QR codes", "Chaque inscrit reçoit un badge personnel la veille."],
          ["4", "Validation", "Le surveillant scanne, saisit le numéro, et le barème du groupe s'applique."],
        ].map(([step, title, text]) => (
          <li key={step} className="rounded-3xl border border-[#e2d4bc] bg-white/80 p-4">
            <p className="text-xs tracking-[0.18em] text-[#9a5b12] uppercase">Étape {step}</p>
            <h2 className="mt-1 font-heading text-xl">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-[#4d5c66]">{text}</p>
          </li>
        ))}
      </ol>

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <RoleCard
          href="/admin"
          icon="admin"
          title="Organisation"
          text="Inscrire les participants, préparer les problèmes, envoyer les QR codes et exporter les résultats."
        />
        <RoleCard
          href="/scan"
          icon="scan"
          title="Surveillant"
          text="Scanner le QR code, vérifier l'identité, choisir le problème validé. Le point part automatiquement."
        />
        <RoleCard
          href="/classement"
          icon="board"
          title="Classement live"
          text="Afficher le tableau en salle. Chaque validation apparaît sans ressaisie."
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
