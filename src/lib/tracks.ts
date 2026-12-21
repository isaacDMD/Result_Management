export type TrackId = "facile" | "avance";

export const TRACKS: Array<{ id: TrackId; label: string; group: string }> = [
  { id: "facile", label: "Facile", group: "TC2" },
  { id: "avance", label: "Intermédiaire à expert", group: "TC1" },
];

export function trackLabel(track: string): string {
  if (track === "facile") return "TC2 · Facile";
  if (track === "avance") return "TC1 · Intermédiaire à expert";
  return "Groupe à assigner";
}

export function trackFromGroup(group: string): TrackId | "" {
  const value = group.trim().toUpperCase();
  if (value === "TC1" || value === "AVANCE" || value === "GROUPE 1") return "avance";
  if (value === "TC2" || value === "FACILE" || value === "GROUPE 2") return "facile";
  return "";
}
