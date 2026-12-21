import { requireViewer } from "@/lib/auth";
import { exportCsv } from "@/lib/competition";

export async function GET(request: Request) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  const csv = await exportCsv();
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="resultats.csv"',
      "cache-control": "private, no-store",
    },
  });
}
