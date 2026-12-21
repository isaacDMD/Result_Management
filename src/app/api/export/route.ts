import { requireStaff } from "@/lib/auth";
import { exportCsv } from "@/lib/competition";

export async function GET(request: Request) {
  const staff = await requireStaff(request, ["admin"]);
  if (staff instanceof Response) return staff;
  const csv = await exportCsv();
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="resultats.csv"',
      "cache-control": "private, no-store",
    },
  });
}
