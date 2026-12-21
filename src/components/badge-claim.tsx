"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/client";

export function BadgeClaim() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await api<{ ok: boolean }>("/api/badge/claim", {
        method: "POST",
        body: JSON.stringify({ name, email }),
      });
      router.replace("/mon-badge");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Nom ou email incorrect.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell current="/mon-badge">
      <Card className="mx-auto max-w-md border-[#e2d4bc] bg-white/85">
        <CardHeader>
          <CardTitle>Mon badge</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-6 text-[#4d5c66]">
            Entrez le nom de famille, ou le nom et le prénom, avec l&apos;email de votre inscription. Le prénom seul ne
            suffit pas.
          </p>
          <div className="space-y-2">
            <Label htmlFor="badge-name">Nom</Label>
            <Input
              id="badge-name"
              className="h-11"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nom, ou nom et prénom"
              autoComplete="family-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="badge-email">Email</Label>
            <Input
              id="badge-email"
              className="h-11"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="email d'inscription"
              autoComplete="email"
            />
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button className="h-11 w-full" disabled={busy || !name.trim() || !email.trim()} onClick={() => void submit()}>
            Afficher mon badge
          </Button>
        </CardContent>
      </Card>
    </AppShell>
  );
}
