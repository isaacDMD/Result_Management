import { cookies } from "next/headers";
import { cookieValue, readStaffCookie, staffFromToken, type StaffRole, type StaffUser } from "@/lib/staff";

export async function requireStaff(request: Request, roles: StaffRole[]): Promise<StaffUser | Response> {
  const staff = await staffFromToken(readStaffCookie(request));
  if (!staff) {
    return Response.json({ error: "Connexion staff requise." }, { status: 401 });
  }
  if (!roles.includes(staff.role)) {
    return Response.json({ error: "Accès réservé." }, { status: 403 });
  }
  return staff;
}

export async function pageStaff(): Promise<StaffUser | null> {
  const jar = await cookies();
  return staffFromToken(jar.get("jury_staff")?.value ?? null);
}

export function staffFromCookieHeader(header: string | null): Promise<StaffUser | null> {
  return staffFromToken(cookieValue(header, "jury_staff"));
}
