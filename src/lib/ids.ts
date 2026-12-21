import { randomBytes, randomUUID } from "node:crypto";

const SHORT_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function newId(): string {
  return randomUUID();
}

export function newToken(): string {
  return randomBytes(18).toString("base64url");
}

export function newShortCode(): string {
  const bytes = randomBytes(6);
  let code = "";
  for (const byte of bytes) {
    code += SHORT_ALPHABET[byte % SHORT_ALPHABET.length];
  }
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

export function normalizeLookup(raw: string): string {
  const trimmed = raw.trim();
  try {
    const url = new URL(trimmed);
    const parts = url.pathname.split("/").filter(Boolean);
    const last = parts.at(-1);
    if (last) return decodeURIComponent(last);
  } catch {
    // Not a URL: treat as token or short code.
  }
  return trimmed.replace(/^IAI:/i, "");
}
