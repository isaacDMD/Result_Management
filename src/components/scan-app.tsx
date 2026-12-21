"use client";

import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/client";
import type { Problem } from "@/lib/types";

type LookupResult = {
  participant: { id: string; name: string; school: string; short_code: string; token: string };
  solved: number[];
  score: number;
};

export function ScanApp({
  problems: initialProblems,
  status: initialStatus,
}: {
  problems: Problem[];
  status: string;
}) {
  const [problems] = useState<Problem[]>(initialProblems);
  const [status] = useState(initialStatus);
  const [lookup, setLookup] = useState("");
  const [manual, setManual] = useState("");
  const [proctor, setProctor] = useState("");
  const [found, setFound] = useState<LookupResult | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScan = useRef("");

  useEffect(() => {
    const scanner = new Html5Qrcode("qr-reader");
    scannerRef.current = scanner;
    scanner
      .start(
        { facingMode: "environment" },
        { fps: 8, qrbox: { width: 240, height: 240 } },
        (decoded) => {
          if (decoded === lastScan.current) return;
          lastScan.current = decoded;
          void identify(decoded);
        },
        () => undefined,
      )
      .catch(() => {
        setCameraError("Caméra indisponible. Saisissez le code court ou le jeton du participant.");
      });
    return () => {
      try {
        if (scanner.isScanning) {
          void scanner.stop().catch(() => undefined);
        }
      } catch {
        // React Strict Mode can unmount before the camera starts.
      }
    };
  }, []);

  async function identify(value: string, silent = false) {
    setBusy(true);
    try {
      const result = await api<LookupResult>("/api/lookup", {
        method: "POST",
        body: JSON.stringify({ lookup: value }),
      });
      setLookup(result.participant.token);
      setFound(result);
      if (!silent) toast.success(`${result.participant.name} identifié`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Lecture impossible");
    } finally {
      setBusy(false);
    }
  }

  async function validate(problemNumber: number) {
    if (!found) return;
    setBusy(true);
    try {
      const result = await api<{ participant_name: string; problem_number: number; points: number; score: number }>(
        "/api/validate",
        {
          method: "POST",
          body: JSON.stringify({ lookup, problemNumber, proctorName: proctor }),
        },
      );
      toast.success(
        `${result.participant_name} : problème ${result.problem_number} validé (+${result.points}). Score ${result.score}.`,
      );
      await identify(lookup, true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Validation refusée");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell current="/scan">
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card className="border-[#e2d4bc] bg-white/85">
          <CardHeader>
            <CardTitle>Scanner le QR code</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div id="qr-reader" className="overflow-hidden rounded-2xl bg-[#12202b]" />
            {cameraError ? <p className="text-sm text-[#9a5b12]">{cameraError}</p> : null}
            <div className="space-y-2">
              <Label htmlFor="manual">Code court ou jeton</Label>
              <div className="flex gap-2">
                <Input
                  id="manual"
                  value={manual}
                  onChange={(event) => setManual(event.target.value)}
                  placeholder="ex. K7M-3Q2"
                  className="h-11"
                />
                <Button className="h-11" disabled={busy || !manual.trim()} onClick={() => void identify(manual)}>
                  Identifier
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="proctor">Nom du surveillant</Label>
              <Input
                id="proctor"
                value={proctor}
                onChange={(event) => setProctor(event.target.value)}
                placeholder="Optionnel"
                className="h-11"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#e2d4bc] bg-white/85">
          <CardHeader>
            <CardTitle>Valider un problème</CardTitle>
          </CardHeader>
          <CardContent>
            {status !== "live" ? (
              <p className="rounded-2xl bg-[#f7f1e6] p-4 text-sm">
                Les validations sont fermées. Passez la compétition en cours depuis l&apos;organisation.
              </p>
            ) : null}
            {!found ? (
              <p className="text-sm leading-6 text-[#4d5c66]">
                Scannez le badge du participant. Son nom s&apos;affiche ici, puis il suffit de toucher le
                numéro du problème déjà vérifié.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="rounded-3xl bg-[#12202b] p-5 text-[#f7f1e6]">
                  <p className="text-xs tracking-[0.18em] text-[#f3c56b] uppercase">Participant</p>
                  <h2 className="mt-1 font-heading text-3xl">{found.participant.name}</h2>
                  <p className="text-sm text-[#d5dee4]">
                    {found.participant.school || "Établissement non renseigné"} · {found.participant.short_code}
                  </p>
                  <p className="mt-3 text-lg">Score actuel : {found.score}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {problems.map((problem) => {
                    const done = found.solved.includes(problem.number);
                    return (
                      <Button
                        key={problem.id}
                        disabled={busy || done || status !== "live"}
                        variant={done ? "secondary" : "default"}
                        className="h-auto min-h-20 flex-col items-start whitespace-normal px-3 py-3 text-left"
                        onClick={() => void validate(problem.number)}
                      >
                        <span className="text-lg">P{problem.number}</span>
                        <span className="text-xs opacity-80">{problem.title}</span>
                        <span className="text-xs">{done ? "Déjà validé" : `+${problem.points} pt`}</span>
                      </Button>
                    );
                  })}
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setFound(null);
                    setLookup("");
                    lastScan.current = "";
                  }}
                >
                  Scanner un autre participant
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
