"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client";

export function StaffCodeForm() {
  const router = useRouter();
  const [currentCode, setCurrentCode] = useState("");
  const [nextCode, setNextCode] = useState("");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Changer mon code</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        <Input
          type="password"
          placeholder="Code actuel"
          value={currentCode}
          onChange={(event) => setCurrentCode(event.target.value)}
        />
        <Input
          type="password"
          placeholder="Nouveau code, 8 caractères minimum"
          value={nextCode}
          onChange={(event) => setNextCode(event.target.value)}
        />
        <Button
          variant="secondary"
          disabled={currentCode.trim().length < 8 || nextCode.trim().length < 8}
          onClick={() =>
            void api("/api/staff/session", {
              method: "PATCH",
              body: JSON.stringify({ current_code: currentCode, next_code: nextCode }),
            })
              .then(() => {
                toast.success("Code changé. Reconnectez-vous.");
                router.replace("/acces");
                router.refresh();
              })
              .catch((caught: unknown) => {
                toast.error(caught instanceof Error ? caught.message : "Changement impossible");
              })
          }
        >
          Enregistrer
        </Button>
      </CardContent>
    </Card>
  );
}
