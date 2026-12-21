import { refuseCrossSite } from "@/lib/csrf";
import {
  changeOwnCode,
  clearStaffCookie,
  loginStaff,
  logoutStaff,
  readStaffCookie,
  setupFirstAdmin,
  staffCookie,
  staffCount,
  staffFromToken,
} from "@/lib/staff";

export async function GET(request: Request) {
  const staff = await staffFromToken(readStaffCookie(request));
  return Response.json(
    { staff, needs_setup: (await staffCount()) === 0 },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  try {
    const body = (await request.json()) as { name?: string; code?: string; setup?: boolean };
    const result = body.setup
      ? await setupThenLogin(body.name ?? "", body.code ?? "")
      : await loginStaff(body.name ?? "", body.code ?? "");
    return Response.json(
      { staff: result.staff },
      { headers: { "set-cookie": staffCookie(result.token), "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Connexion impossible" },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const staff = await staffFromToken(readStaffCookie(request));
  if (!staff) return Response.json({ error: "Connexion staff requise." }, { status: 401 });
  try {
    const body = (await request.json()) as { current_code?: string; next_code?: string };
    await changeOwnCode(staff.id, body.current_code ?? "", body.next_code ?? "");
    return Response.json(
      { ok: true },
      { headers: { "set-cookie": clearStaffCookie(), "cache-control": "private, no-store" } },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Changement impossible" },
      { status: 400 },
    );
  }
}

export async function DELETE(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  await logoutStaff(readStaffCookie(request));
  return Response.json({ ok: true }, { headers: { "set-cookie": clearStaffCookie() } });
}

async function setupThenLogin(name: string, code: string) {
  await setupFirstAdmin({ name, code });
  return loginStaff(name, code);
}
