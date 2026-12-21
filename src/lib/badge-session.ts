import { cookieValue } from "@/lib/staff";

const COOKIE = "jury_badge";
const MAX_AGE = 12 * 60 * 60;

export function readBadgeCookie(request: Request): string | null {
  return cookieValue(request.headers.get("cookie"), COOKIE);
}

export function badgeCookie(token: string): string {
  const secure = cookieSecure();
  return `${COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`;
}

export function clearBadgeCookie(): string {
  const secure = cookieSecure();
  return `${COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`;
}

export function badgeCookieName(): string {
  return COOKIE;
}

function cookieSecure(): string {
  return process.env.CURSOR_APP_ID || process.env.VERCEL ? "; Secure" : "";
}
