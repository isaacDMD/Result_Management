import { exportCsv } from "@/lib/competition";

export async function GET() {
  const csv = await exportCsv();
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="resultats.csv"',
      "cache-control": "no-store",
    },
  });
}
