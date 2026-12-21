"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useLive } from "@/hooks/use-live";
import { api } from "@/lib/client";
import type { EmailRecord, Snapshot } from "@/lib/types";

type AdminSnapshot = Snapshot & { mail_mode: "smtp" | "preview" };

export function AdminApp({
  initial,
  initialEmails,
}: {
  initial: AdminSnapshot;
  initialEmails: EmailRecord[];
}) {
  const [data, setData] = useState<AdminSnapshot>(initial);
  const [emails, setEmails] = useState<EmailRecord[]>(initialEmails);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(initial.competition.name);
  const [venue, setVenue] = useState(initial.competition.venue);
  const [participantName, setParticipantName] = useState("");
  const [participantEmail, setParticipantEmail] = useState("");
  const [participantSchool, setParticipantSchool] = useState("");
  const [csv, setCsv] = useState("nom,email,etablissement\n");
  const [problemNumber, setProblemNumber] = useState("");
  const [problemTitle, setProblemTitle] = useState("");
  const [problemPoints, setProblemPoints] = useState("1");
  const [preview, setPreview] = useState<EmailRecord | null>(null);

  const load = useCallback(async () => {
    try {
      const snapshot = await api<AdminSnapshot>("/api/snapshot");
      setData(snapshot);
      const mail = await api<{ emails: EmailRecord[] }>("/api/emails");
      setEmails(mail.emails);
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Chargement impossible");
    }
  }, []);

  useLive(load);

  async function run(action: () => Promise<void>, success: string) {
    try {
      await action();
      toast.success(success);
      await load();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Action impossible");
    }
  }

  return (
    <AppShell current="/admin">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] text-[#9a5b12] uppercase">Organisation</p>
          <h1 className="font-heading text-4xl">Préparer et suivre la compétition</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => window.open("/api/export", "_blank")}>
            Export CSV
          </Button>
          <Link href="/badges" className="inline-flex h-8 items-center rounded-lg border border-border px-2.5 text-sm">
            Imprimer les badges
          </Link>
        </div>
      </div>

      {error ? <p className="mb-4 text-destructive">{error}</p> : null}
      {data ? (
        <Tabs defaultValue="session">
          <TabsList className="mb-4 flex h-auto w-full flex-wrap justify-start">
            <TabsTrigger value="session">Session</TabsTrigger>
            <TabsTrigger value="participants">Participants</TabsTrigger>
            <TabsTrigger value="problems">Problèmes</TabsTrigger>
            <TabsTrigger value="validations">Validations</TabsTrigger>
            <TabsTrigger value="emails">Emails</TabsTrigger>
          </TabsList>

          <TabsContent value="session" className="space-y-4">
            {data.competition.is_sample ? (
              <p className="rounded-2xl bg-[#f3c56b]/40 px-4 py-3 text-sm">
                Données d&apos;exemple. Modifiez la session ou rechargez la démo avant le jour J.
              </p>
            ) : null}
            <Card>
              <CardHeader>
                <CardTitle>Identité de la compétition</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="cname">Nom</Label>
                  <Input id="cname" value={name} onChange={(event) => setName(event.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="venue">Lieu</Label>
                  <Input id="venue" value={venue} onChange={(event) => setVenue(event.target.value)} />
                </div>
                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <Button
                    onClick={() =>
                      void run(
                        () => api("/api/competition", { method: "PATCH", body: JSON.stringify({ name, venue }) }),
                        "Session enregistrée",
                      )
                    }
                  >
                    Enregistrer
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      void run(
                        () => api("/api/competition", { method: "PATCH", body: JSON.stringify({ status: "draft" }) }),
                        "Session en préparation",
                      )
                    }
                  >
                    Préparation
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      void run(
                        () => api("/api/competition", { method: "PATCH", body: JSON.stringify({ status: "live" }) }),
                        "Validations ouvertes",
                      )
                    }
                  >
                    Ouvrir les validations
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      void run(
                        () => api("/api/competition", { method: "PATCH", body: JSON.stringify({ status: "closed" }) }),
                        "Compétition clôturée",
                      )
                    }
                  >
                    Clôturer
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      void run(() => api("/api/reset", { method: "POST", body: "{}" }), "Démo rechargée")
                    }
                  >
                    Recharger la démo
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground sm:col-span-2">
                  Statut actuel : <Badge variant="secondary">{data.competition.status}</Badge>
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="participants" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Inscrire un participant</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-3">
                <Input placeholder="Nom" value={participantName} onChange={(e) => setParticipantName(e.target.value)} />
                <Input placeholder="Email" value={participantEmail} onChange={(e) => setParticipantEmail(e.target.value)} />
                <Input
                  placeholder="Établissement"
                  value={participantSchool}
                  onChange={(e) => setParticipantSchool(e.target.value)}
                />
                <Button
                  className="sm:col-span-3"
                  onClick={() =>
                    void run(async () => {
                      await api("/api/participants", {
                        method: "POST",
                        body: JSON.stringify({
                          name: participantName,
                          email: participantEmail,
                          school: participantSchool,
                        }),
                      });
                      setParticipantName("");
                      setParticipantEmail("");
                      setParticipantSchool("");
                    }, "Participant inscrit, QR code généré")
                  }
                >
                  Ajouter et générer le QR
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Import CSV</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea value={csv} onChange={(event) => setCsv(event.target.value)} rows={5} />
                <Button
                  variant="secondary"
                  onClick={() =>
                    void run(async () => {
                      const result = await api<{ added: number; skipped: number }>("/api/participants", {
                        method: "POST",
                        body: JSON.stringify({ csv }),
                      });
                      toast.message(`${result.added} ajouté(s), ${result.skipped} ignoré(s)`);
                    }, "Import terminé")
                  }
                >
                  Importer
                </Button>
              </CardContent>
            </Card>
            <div className="overflow-x-auto rounded-3xl border bg-white/80">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="p-3">Nom</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Code</th>
                    <th className="p-3">Badge</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.participants.map((participant) => (
                    <tr key={participant.id} className="border-b last:border-0">
                      <td className="p-3">{participant.name}</td>
                      <td className="p-3">{participant.email}</td>
                      <td className="p-3 font-mono">{participant.short_code}</td>
                      <td className="p-3">
                        <Link className="underline" href={`/badge/${participant.token}`}>
                          Ouvrir
                        </Link>
                      </td>
                      <td className="p-3">
                        <Button
                          variant="ghost"
                          onClick={() =>
                            void run(
                              () => api(`/api/participants/${participant.id}`, { method: "DELETE" }),
                              "Participant retiré",
                            )
                          }
                        >
                          Retirer
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="problems" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Ajouter un problème</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-4">
                <Input placeholder="N°" value={problemNumber} onChange={(e) => setProblemNumber(e.target.value)} />
                <Input
                  className="sm:col-span-2"
                  placeholder="Titre"
                  value={problemTitle}
                  onChange={(e) => setProblemTitle(e.target.value)}
                />
                <Input placeholder="Points" value={problemPoints} onChange={(e) => setProblemPoints(e.target.value)} />
                <Button
                  className="sm:col-span-4"
                  onClick={() =>
                    void run(async () => {
                      await api("/api/problems", {
                        method: "POST",
                        body: JSON.stringify({
                          number: Number(problemNumber),
                          title: problemTitle,
                          points: Number(problemPoints),
                        }),
                      });
                      setProblemNumber("");
                      setProblemTitle("");
                      setProblemPoints("1");
                    }, "Problème ajouté")
                  }
                >
                  Ajouter
                </Button>
              </CardContent>
            </Card>
            <ul className="space-y-2">
              {data.problems.map((problem) => (
                <li key={problem.id} className="flex items-center justify-between rounded-2xl border bg-white/80 px-4 py-3">
                  <span>
                    P{problem.number} · {problem.title} · {problem.points} pt
                  </span>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      void run(() => api(`/api/problems/${problem.id}`, { method: "DELETE" }), "Problème retiré")
                    }
                  >
                    Retirer
                  </Button>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="validations">
            {data.validations.length === 0 ? <p>Aucune validation pour le moment.</p> : null}
            <ul className="space-y-2">
              {data.validations.map((validation) => (
                <li key={validation.id} className="flex items-center justify-between rounded-2xl border bg-white/80 px-4 py-3">
                  <span>
                    {validation.participant_name} · P{validation.problem_number} (+{validation.points}) ·{" "}
                    {validation.proctor_name}
                  </span>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      void run(
                        () => api(`/api/validations/${validation.id}`, { method: "DELETE" }),
                        "Validation annulée",
                      )
                    }
                  >
                    Annuler
                  </Button>
                </li>
              ))}
            </ul>
          </TabsContent>

          <TabsContent value="emails" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Envois</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {data.mail_mode === "smtp"
                    ? "SMTP configuré : les emails partent réellement."
                    : "Aucun SMTP configuré : les emails sont générés dans la boîte d'aperçu, prêts à être relus ou envoyés plus tard."}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() =>
                      void run(
                        () => api("/api/emails", { method: "POST", body: JSON.stringify({ kind: "qr" }) }),
                        "Emails QR préparés",
                      )
                    }
                  >
                    Envoyer les QR codes
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      void run(
                        () => api("/api/emails", { method: "POST", body: JSON.stringify({ kind: "recap" }) }),
                        "Récapitulatifs préparés",
                      )
                    }
                  >
                    Envoyer les remerciements
                  </Button>
                </div>
              </CardContent>
            </Card>
            <div className="grid gap-3 lg:grid-cols-2">
              <ul className="space-y-2">
                {emails.length === 0 ? <li>Aucun email généré.</li> : null}
                {emails.map((email) => (
                  <li key={email.id}>
                    <button
                      className="w-full rounded-2xl border bg-white/80 px-4 py-3 text-left"
                      onClick={() => setPreview(email)}
                    >
                      <span className="block font-medium">{email.subject}</span>
                      <span className="text-xs text-muted-foreground">
                        {email.to_email} · {email.status}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="min-h-64 rounded-2xl border bg-white p-3">
                {preview ? (
                  <iframe title="Aperçu email" className="h-[760px] w-full" srcDoc={preview.body_html} />
                ) : (
                  <p className="text-sm text-muted-foreground">Sélectionnez un email pour le prévisualiser.</p>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      ) : null}
    </AppShell>
  );
}
