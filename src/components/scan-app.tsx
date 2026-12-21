"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StaffCodeForm } from "@/components/staff-code-form";
import { api } from "@/lib/client";
import { trackLabel } from "@/lib/tracks";
import type { Problem } from "@/lib/types";

type LookupResult = {
  participant: {
    id: string;
    name: string;
    school: string;
    short_code: string;
    token: string;
    track: string;
    last_name: string;
    first_name: string;
  };
  solved: number[];
  score: number;
};

export function ScanApp({
  problems: initialProblems,
  status: initialStatus,
  proctorName,
}: {
  problems: Problem[];
  status: string;
  proctorName: string;
}) {
  const [problems] = useState<Problem[]>(initialProblems);
  const [status] = useState(initialStatus);
  const [lookup, setLookup] = useState("");
  const [manual, setManual] = useState("");
  const [proctor, setProctor] = useState(proctorName);
  const [problemNumber, setProblemNumber] = useState("");
  const [found, setFound] = useState<LookupResult | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScan = useRef("");

  const trackProblems = useMemo(
    () => problems.filter((problem) => problem.track === found?.participant.track),
    [problems, found],
  );
  const selected = trackProblems.find((problem) => problem.number === Number(problemNumber));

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
      setProblemNumber("");
      if (!silent) toast.success(`${result.participant.name} identifié`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Lecture impossible");
    } finally {
      setBusy(false);
    }
  }

  async function validate(number: number) {
    if (!found) return;
    setBusy(true);
    try {
      const result = await api<{ participant_name: string; problem_number: number; points: number; score: number }>(
        "/api/validate",
        {
          method: "POST",
          body: JSON.stringify({ lookup, problemNumber: number, proctorName: proctor }),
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
            <CardTitle>1. Identifier le participant</CardTitle>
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
            <CardTitle>2. Valider l&apos;épreuve du bon groupe</CardTitle>
          </CardHeader>
          <CardContent>
            {status !== "live" ? (
              <p className="rounded-2xl bg-[#f7f1e6] p-4 text-sm">
                Les validations sont fermées. Passez la compétition en cours depuis l&apos;organisation.
              </p>
            ) : null}
            {!found ? (
              <p className="text-sm leading-6 text-[#4d5c66]">
                Après le scan, le groupe TC1 ou TC2 s&apos;affiche. Saisissez ensuite le numéro de l&apos;épreuve
                vérifiée : le barème de ce groupe est appliqué automatiquement.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="rounded-3xl bg-[#12202b] p-5 text-[#f7f1e6]">
                  <p className="text-xs tracking-[0.18em] text-[#f3c56b] uppercase">
                    {trackLabel(found.participant.track)}
                  </p>
                  <h2 className="mt-1 font-heading text-3xl">
                    {found.participant.first_name} {found.participant.last_name}
                  </h2>
                  <p className="text-sm text-[#d5dee4]">{found.participant.short_code}</p>
                  <p className="mt-3 text-lg">Score actuel : {found.score}</p>
                </div>
                {!found.participant.track ? (
                  <p className="rounded-2xl bg-[#f3c56b]/40 p-4 text-sm">
                    Assignez d&apos;abord TC1 ou TC2 à ce participant dans Organisation.
                  </p>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <Input
                        value={problemNumber}
                        onChange={(event) => setProblemNumber(event.target.value)}
                        placeholder="Numéro d'épreuve"
                        className="h-11"
                        inputMode="numeric"
                      />
                      <Button
                        className="h-11"
                        disabled={busy || !selected || found.solved.includes(selected.number) || status !== "live"}
                        onClick={() => selected && void validate(selected.number)}
                      >
                        Valider
                      </Button>
                    </div>
                    {selected ? (
                      <p className="rounded-2xl bg-[#f7f1e6] p-3 text-sm">
                        {selected.level} · {selected.title} · {selected.points} points
                        <span className="mt-1 block text-[#5c6b75]">{selected.statement}</span>
                      </p>
                    ) : problemNumber.trim() ? (
                      <p className="rounded-2xl bg-[#f3c56b]/40 p-3 text-sm">
                        Aucune épreuve {problemNumber.trim()} dans {trackLabel(found.participant.track)}.
                      </p>
                    ) : null}
                    <div className="max-h-80 space-y-2 overflow-y-auto">
                      {trackProblems.map((problem) => {
                        const done = found.solved.includes(problem.number);
                        return (
                          <button
                            key={problem.id}
                            disabled={busy || done || status !== "live"}
                            className="flex w-full items-center justify-between rounded-2xl border bg-white px-3 py-2 text-left disabled:opacity-50"
                            onClick={() => setProblemNumber(String(problem.number))}
                          >
                            <span>
                              P{problem.number} · {problem.title}
                              <span className="block text-xs text-[#5c6b75]">{problem.level}</span>
                            </span>
                            <span className="text-sm">{done ? "Validé" : `+${problem.points}`}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                <Button
                  variant="outline"
                  onClick={() => {
                    setFound(null);
                    setLookup("");
                    setProblemNumber("");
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
      <div className="mt-4">
        <StaffCodeForm />
      </div>
    </AppShell>
  );
}
