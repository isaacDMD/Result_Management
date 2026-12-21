"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/client";

export function StaffAccess() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [needsSetup, setNeedsSetup] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void api<{ staff: { role: string } | null; needs_setup: boolean }>("/api/staff/session")
      .then((session) => {
        if (session.staff) {
          router.replace(session.staff.role === "admin" ? "/admin" : "/scan");
          return;
        }
        setNeedsSetup(session.needs_setup);
        setReady(true);
      })
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Accès indisponible");
        setReady(true);
      });
  }, [router]);

  async function submit() {
    setError(null);
    try {
      const result = await api<{ staff: { role: string } }>("/api/staff/session", {
        method: "POST",
        body: JSON.stringify({ name, code, setup: needsSetup }),
      });
      const fallback = result.staff.role === "admin" ? "/admin" : "/scan";
      const destination =
        result.staff.role === "proctor" && next && next !== "/scan" ? "/scan" : (next ?? fallback);
      router.replace(destination);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Connexion impossible");
    }
  }

  return (
    <AppShell current="/acces">
      <Card className="mx-auto max-w-md border-[#e2d4bc] bg-white/85">
        <CardHeader>
          <CardTitle>{needsSetup ? "Créer le compte administrateur" : "Accès staff"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-6 text-[#4d5c66]">
            {needsSetup
              ? "Choisissez un nom et un code d'au moins 8 caractères. Ce compte pourra tout gérer, y compris créer les surveillants."
              : "Les participants ouvrent leur badge et le classement sans compte. L'administration et la saisie des notes demandent un compte staff."}
          </p>
          {!ready ? <p className="text-sm">Chargement…</p> : null}
          <div className="space-y-2">
            <Label htmlFor="staff-name">Nom</Label>
            <Input id="staff-name" value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="staff-code">Code</Label>
            <Input
              id="staff-code"
              type="password"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button className="w-full" disabled={!ready || !name.trim() || code.trim().length < 8} onClick={() => void submit()}>
            {needsSetup ? "Créer et entrer" : "Entrer"}
          </Button>
        </CardContent>
      </Card>
    </AppShell>
  );
}

function safeNext(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}
