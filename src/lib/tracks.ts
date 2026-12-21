export type TrackId = "facile" | "avance";

export const TRACKS: Array<{ id: TrackId; label: string; group: string }> = [
  { id: "facile", label: "Facile", group: "TC1" },
  { id: "avance", label: "Intermédiaire à expert", group: "TC2" },
];

export function trackLabel(track: string): string {
  if (track === "facile") return "TC1 · Facile";
  if (track === "avance") return "TC2 · Intermédiaire à expert";
  return "Groupe à assigner";
}

export function trackFromGroup(group: string): TrackId | "" {
  const value = group.trim().toUpperCase();
  if (value === "TC1" || value === "FACILE") return "facile";
  if (value === "TC2" || value === "AVANCE" || value === "INTERMEDIAIRE" || value === "INTERMÉDIAIRE") return "avance";
  return "";
}
