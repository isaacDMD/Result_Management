"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client";

type StaffRow = { id: string; name: string; role: "admin" | "proctor" };

export function StaffPanel({ initial }: { initial: StaffRow[] }) {
  const [rows, setRows] = useState<StaffRow[]>(initial);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [role, setRole] = useState<"admin" | "proctor">("proctor");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const result = await api<{ staff: StaffRow[] }>("/api/staff");
      setRows(result.staff);
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Liste staff indisponible");
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Ajouter un compte</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          <Input placeholder="Nom" value={name} onChange={(event) => setName(event.target.value)} />
          <Input
            placeholder="Code, 8 caractères minimum"
            type="password"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <select
            className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
            value={role}
            onChange={(event) => setRole(event.target.value === "admin" ? "admin" : "proctor")}
          >
            <option value="proctor">Surveillant</option>
            <option value="admin">Administrateur</option>
          </select>
          <Button
            onClick={() =>
              void api("/api/staff", {
                method: "POST",
                body: JSON.stringify({ name, role, code }),
              })
                .then(async () => {
                  setName("");
                  setCode("");
                  toast.success("Compte créé");
                  await load();
                })
                .catch((caught: unknown) => {
                  toast.error(caught instanceof Error ? caught.message : "Création impossible");
                })
            }
          >
            Créer
          </Button>
          <p className="text-sm text-muted-foreground sm:col-span-4">
            Un surveillant peut seulement identifier un participant et valider une épreuve. Un administrateur voit et modifie tout.
          </p>
        </CardContent>
      </Card>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.id} className="flex items-center justify-between rounded-2xl border bg-white/80 px-4 py-3">
            <span>
              {row.name} · {row.role === "admin" ? "Administrateur" : "Surveillant"}
            </span>
            <Button
              variant="ghost"
              onClick={() =>
                void api(`/api/staff/${row.id}`, { method: "DELETE" })
                  .then(async () => {
                    toast.success("Compte retiré");
                    await load();
                  })
                  .catch((caught: unknown) => {
                    toast.error(caught instanceof Error ? caught.message : "Suppression impossible");
                  })
              }
            >
              Retirer
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
