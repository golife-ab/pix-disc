import { getAdminHandles } from "@/server/firebase-admin";

export type BearerAuth =
  | { ok: true; uid: string }
  | { ok: false; status: number; error: string };

export function readBearerToken(header: string | null): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1]?.trim() || null;
}

/** Verify Firebase ID token via Admin. Soft-fails when Admin is not configured. */
export async function verifyBearerAuth(
  authorization: string | null,
): Promise<BearerAuth> {
  const token = readBearerToken(authorization);
  if (!token) return { ok: false, status: 401, error: "missing_token" };

  const admin = getAdminHandles();
  if (!admin) return { ok: false, status: 503, error: "admin_unavailable" };

  try {
    const decoded = await admin.auth.verifyIdToken(token);
    if (!decoded.uid) return { ok: false, status: 401, error: "invalid_token" };
    return { ok: true, uid: decoded.uid };
  } catch {
    return { ok: false, status: 401, error: "invalid_token" };
  }
}
