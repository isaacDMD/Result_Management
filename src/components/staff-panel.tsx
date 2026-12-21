"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StaffCodeForm } from "@/components/staff-code-form";
import { api } from "@/lib/client";

type StaffRow = { id: string; name: string; role: "admin" | "proctor" };

export function StaffPanel({ initial, currentStaffId }: { initial: StaffRow[]; currentStaffId: string }) {
  const [rows, setRows] = useState<StaffRow[]>(initial);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [role, setRole] = useState<"admin" | "proctor">("proctor");
  const [error, setError] = useState<string | null>(null);
  const [resetId, setResetId] = useState<string | null>(null);
  const [resetCode, setResetCode] = useState("");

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
      <StaffCodeForm />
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
          <li key={row.id} className="space-y-2 rounded-2xl border bg-white/80 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <span>
                {row.name} · {row.role === "admin" ? "Administrateur" : "Surveillant"}
              </span>
              <div className="flex gap-1">
                {row.id === currentStaffId ? null : (
                  <Button variant="ghost" onClick={() => setResetId(resetId === row.id ? null : row.id)}>
                    Nouveau code
                  </Button>
                )}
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
              </div>
            </div>
            {resetId === row.id ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  type="password"
                  placeholder="Nouveau code, 8 caractères minimum"
                  value={resetCode}
                  onChange={(event) => setResetCode(event.target.value)}
                />
                <Button
                  variant="secondary"
                  disabled={resetCode.trim().length < 8}
                  onClick={() =>
                    void api(`/api/staff/${row.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ code: resetCode }),
                    })
                      .then(() => {
                        setResetCode("");
                        setResetId(null);
                        toast.success("Code réinitialisé. La personne devra se reconnecter.");
                      })
                      .catch((caught: unknown) => {
                        toast.error(caught instanceof Error ? caught.message : "Réinitialisation impossible");
                      })
                  }
                >
                  Réinitialiser
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
