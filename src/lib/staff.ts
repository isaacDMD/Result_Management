import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { sql } from "@/lib/db";
import { newId } from "@/lib/ids";

const scrypt = promisify(scryptCallback);
const COOKIE = "jury_staff";
const SESSION_MS = 12 * 60 * 60 * 1000;
const failures = new Map<string, { count: number; resetAt: number }>();

export type StaffRole = "admin" | "proctor";

export type StaffUser = {
  id: string;
  name: string;
  role: StaffRole;
};

export async function staffCount(): Promise<number> {
  const rows = await sql<{ count: string }>("select count(*)::text as count from staff");
  return Number(rows[0]?.count ?? 0);
}

export async function listStaff(): Promise<StaffUser[]> {
  return sql<StaffUser>("select id, name, role from staff order by role, name");
}

export async function createStaff(input: { name: string; role: string; code: string }): Promise<StaffUser> {
  const name = input.name.trim();
  const role = input.role === "proctor" ? "proctor" : input.role === "admin" ? "admin" : "";
  const code = input.code.trim();
  if (name.length < 2) throw new Error("Le nom doit contenir au moins 2 caractères.");
  if (!role) throw new Error("Rôle invalide.");
  if (code.length < 8) throw new Error("Le code doit contenir au moins 8 caractères.");
  const id = newId();
  try {
    await sql("insert into staff (id, name, role, code_hash) values ($1, $2, $3, $4)", [
      id,
      name,
      role,
      await hashCode(code),
    ]);
  } catch {
    throw new Error("Ce nom est déjà utilisé.");
  }
  return { id, name, role };
}

export async function setupFirstAdmin(input: { name: string; code: string }): Promise<StaffUser> {
  if ((await staffCount()) > 0) throw new Error("L'administration est déjà configurée.");
  return createStaff({ ...input, role: "admin" });
}

export async function changeOwnCode(staffId: string, currentCode: string, nextCode: string): Promise<void> {
  const code = nextCode.trim();
  if (code.length < 8) throw new Error("Le code doit contenir au moins 8 caractères.");
  const rows = await sql<{ code_hash: string }>("select code_hash from staff where id = $1", [staffId]);
  if (!rows[0] || !(await verifyCode(currentCode, rows[0].code_hash))) {
    throw new Error("Code actuel incorrect.");
  }
  await sql("update staff set code_hash = $2 where id = $1", [staffId, await hashCode(code)]);
  await sql("delete from staff_sessions where staff_id = $1", [staffId]);
}

export async function resetStaffCode(id: string, nextCode: string, actorId: string): Promise<void> {
  if (id === actorId) throw new Error("Changez votre propre code avec le code actuel.");
  const code = nextCode.trim();
  if (code.length < 8) throw new Error("Le code doit contenir au moins 8 caractères.");
  const rows = await sql<StaffUser>("select id, name, role from staff where id = $1", [id]);
  if (!rows[0]) throw new Error("Compte introuvable.");
  await sql("update staff set code_hash = $2 where id = $1", [id, await hashCode(code)]);
  await sql("delete from staff_sessions where staff_id = $1", [id]);
}

export async function removeStaff(id: string, actorId: string): Promise<void> {
  if (id === actorId) throw new Error("Vous ne pouvez pas retirer votre propre compte.");
  const rows = await sql<StaffUser>("select id, name, role from staff where id = $1", [id]);
  if (!rows[0]) throw new Error("Compte introuvable.");
  if (rows[0].role === "admin") {
    const admins = await sql<{ count: string }>("select count(*)::text as count from staff where role = 'admin'");
    if (Number(admins[0]?.count ?? 0) <= 1) throw new Error("Il doit rester au moins un administrateur.");
  }
  await sql("delete from staff where id = $1", [id]);
}

export async function loginStaff(name: string, code: string): Promise<{ staff: StaffUser; token: string }> {
  const key = name.trim().toLowerCase();
  const attempt = failures.get(key);
  if (attempt && attempt.resetAt > Date.now() && attempt.count >= 8) {
    throw new Error("Trop d'essais. Réessayez dans quelques minutes.");
  }
  const rows = await sql<StaffUser & { code_hash: string }>(
    "select id, name, role, code_hash from staff where lower(name) = lower($1)",
    [name.trim()],
  );
  const row = rows[0];
  const ok = row ? await verifyCode(code, row.code_hash) : false;
  if (!row || !ok) {
    const current = failures.get(key);
    failures.set(key, {
      count: current && current.resetAt > Date.now() ? current.count + 1 : 1,
      resetAt: Date.now() + 15 * 60 * 1000,
    });
    throw new Error("Nom ou code incorrect.");
  }
  failures.delete(key);
  const token = randomBytes(32).toString("hex");
  await sql("delete from staff_sessions where expires_at < now()");
  await sql(
    "insert into staff_sessions (id, staff_id, token_hash, expires_at) values ($1, $2, $3, $4)",
    [newId(), row.id, hashToken(token), new Date(Date.now() + SESSION_MS).toISOString()],
  );
  return { staff: { id: row.id, name: row.name, role: row.role }, token };
}

export async function logoutStaff(token: string | null): Promise<void> {
  if (!token) return;
  await sql("delete from staff_sessions where token_hash = $1", [hashToken(token)]);
}

export async function staffFromToken(token: string | null): Promise<StaffUser | null> {
  if (!token) return null;
  const rows = await sql<StaffUser>(
    `select s.id, s.name, s.role
     from staff_sessions ss
     join staff s on s.id = ss.staff_id
     where ss.token_hash = $1 and ss.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export function readStaffCookie(request: Request): string | null {
  return cookieValue(request.headers.get("cookie"), COOKIE);
}

export function staffCookie(token: string): string {
  const secure = cookieSecure();
  return `${COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_MS / 1000}${secure}`;
}

export function clearStaffCookie(): string {
  const secure = cookieSecure();
  return `${COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`;
}

export function cookieValue(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=") || null;
  }
  return null;
}

async function hashCode(code: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scrypt(code, salt, 32)) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}

async function verifyCode(code: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const actual = (await scrypt(code, salt, 32)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function cookieSecure(): string {
  return process.env.CURSOR_APP_ID || process.env.VERCEL ? "; Secure" : "";
}
