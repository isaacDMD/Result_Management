import { headers } from "next/headers";
import { requireIdentity } from "../../cursor/identity";

export async function requireViewer(request: Request): Promise<Response | null> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  return null;
}

export async function pageViewer() {
  const identity = await requireIdentity(await headers());
  if (identity instanceof Response) return null;
  return identity;
}
