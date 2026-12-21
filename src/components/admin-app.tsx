"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { StaffPanel } from "@/components/staff-panel";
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
  initialStaff,
}: {
  initial: AdminSnapshot;
  initialEmails: EmailRecord[];
  initialStaff: Array<{ id: string; name: string; role: "admin" | "proctor" }>;
}) {
  const [data, setData] = useState<AdminSnapshot>(initial);
  const [emails, setEmails] = useState<EmailRecord[]>(initialEmails);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(initial.competition.name);
  const [venue, setVenue] = useState(initial.competition.venue);
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [participantEmail, setParticipantEmail] = useState("");
  const [participantPhone, setParticipantPhone] = useState("");
  const [participantTrack, setParticipantTrack] = useState("");
  const [csv, setCsv] = useState("");
  const [problemNumber, setProblemNumber] = useState("");
  const [problemTitle, setProblemTitle] = useState("");
  const [problemPoints, setProblemPoints] = useState("10");
  const [problemTrack, setProblemTrack] = useState("facile");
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
            <TabsTrigger value="staff">Staff</TabsTrigger>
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
                <Input placeholder="Nom" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                <Input placeholder="Prénom" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                <Input placeholder="Email" value={participantEmail} onChange={(e) => setParticipantEmail(e.target.value)} />
                <Input placeholder="Téléphone" value={participantPhone} onChange={(e) => setParticipantPhone(e.target.value)} />
                <select
                  className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
                  value={participantTrack}
                  onChange={(e) => setParticipantTrack(e.target.value)}
                >
                  <option value="">Groupe à assigner</option>
                  <option value="facile">TC1 · Facile</option>
                  <option value="avance">TC2 · Intermédiaire à expert</option>
                </select>
                <Button
                  className="sm:col-span-3"
                  onClick={() =>
                    void run(async () => {
                      await api("/api/participants", {
                        method: "POST",
                        body: JSON.stringify({
                          last_name: lastName,
                          first_name: firstName,
                          email: participantEmail,
                          phone: participantPhone,
                          track: participantTrack,
                        }),
                      });
                      setLastName("");
                      setFirstName("");
                      setParticipantEmail("");
                      setParticipantPhone("");
                      setParticipantTrack("");
                    }, "Participant inscrit, QR code généré")
                  }
                >
                  Ajouter et générer le QR
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Importer la liste d&apos;inscription</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Collez les lignes du formulaire : horodatage, nom, prénom, email, téléphone, règlement, groupe TC1 ou TC2.
                </p>
                <Textarea
                  value={csv}
                  onChange={(event) => setCsv(event.target.value)}
                  rows={6}
                  placeholder="17/12/2026 12:06:44    NOM    Prénom    email    +228 …    J'ai lu et j'accepte le règlement    TC1"
                />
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
                    <th className="p-3">Horodatage</th>
                    <th className="p-3">Nom</th>
                    <th className="p-3">Prénom</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Téléphone</th>
                    <th className="p-3">Règlement</th>
                    <th className="p-3">Groupe</th>
                    <th className="p-3">Code</th>
                    <th className="p-3">Badge</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.participants.map((participant) => (
                    <tr key={participant.id} className={`border-b last:border-0 ${participant.track ? "" : "bg-[#f3c56b]/20"}`}>
                      <td className="p-3 whitespace-nowrap">{formatStamp(participant.registered_at)}</td>
                      <td className="p-3">{participant.last_name || participant.name}</td>
                      <td className="p-3">{participant.first_name}</td>
                      <td className="p-3">
                        {participant.email}
                        {!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(participant.email) || participant.email.endsWith(".cim") ? (
                          <span className="mt-1 block text-xs text-[#9a5b12]">Email à vérifier</span>
                        ) : null}
                      </td>
                      <td className="p-3 whitespace-nowrap">{participant.phone || "—"}</td>
                      <td className="p-3">{participant.rules_accepted ? "J'ai lu et j'accepte le règlement" : "Manquant"}</td>
                      <td className="p-3">
                        <select
                          className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
                          value={participant.track}
                          onChange={(event) =>
                            void run(
                              () =>
                                api(`/api/participants/${participant.id}`, {
                                  method: "PATCH",
                                  body: JSON.stringify({ track: event.target.value }),
                                }),
                              "Groupe mis à jour",
                            )
                          }
                        >
                          <option value="">À assigner</option>
                          <option value="facile">TC1</option>
                          <option value="avance">TC2</option>
                        </select>
                      </td>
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
                <select
                  className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
                  value={problemTrack}
                  onChange={(e) => setProblemTrack(e.target.value)}
                >
                  <option value="facile">TC1 · Facile</option>
                  <option value="avance">TC2 · Intermédiaire à expert</option>
                </select>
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
                          track: problemTrack,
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
                    {problem.track === "avance" ? "TC2" : "TC1"} · {problem.level || "Épreuve"} · P{problem.number} · {problem.title} · {problem.points} pt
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
                    {validation.participant_name} · {validation.problem_track === "avance" ? "TC2" : "TC1"} P{validation.problem_number} (+{validation.points}) ·{" "}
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

          <TabsContent value="staff">
            <StaffPanel initial={initialStaff} />
          </TabsContent>

          <TabsContent value="emails" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Envois</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {data.mail_mode === "smtp"
                    ? "SMTP configuré : les emails partent réellement vers les participants."
                    : "Aucun SMTP sur ce serveur : les emails restent dans la boîte d'aperçu. L'envoi réel demande SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS et SMTP_FROM."}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() =>
                      void run(async () => {
                        const result = await api<{ sent: number; preview: number; errors: number }>("/api/emails", {
                          method: "POST",
                          body: JSON.stringify({ kind: "qr" }),
                        });
                        toast.message(`${result.sent} envoyé(s), ${result.preview} en aperçu, ${result.errors} échec(s)`);
                      }, "Envoi des QR codes terminé")
                    }
                  >
                    Envoyer les QR codes
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      void run(async () => {
                        const result = await api<{ sent: number; preview: number; errors: number }>("/api/emails", {
                          method: "POST",
                          body: JSON.stringify({ kind: "recap" }),
                        });
                        toast.message(`${result.sent} envoyé(s), ${result.preview} en aperçu, ${result.errors} échec(s)`);
                      }, "Envoi des remerciements terminé")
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

function formatStamp(value: string | Date | null): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
}
