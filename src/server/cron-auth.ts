type EnvMap = Record<string, string | undefined>;

/**
 * Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` when the env is set.
 * Without CRON_SECRET configured, reject (do not leave the refill route open).
 */
export function verifyCronAuth(
  authorization: string | null,
  env: EnvMap = process.env,
): { ok: true } | { ok: false; status: number; error: string } {
  const secret = env.CRON_SECRET?.trim();
  if (!secret) {
    return { ok: false, status: 503, error: "cron_unconfigured" };
  }
  if (!authorization) {
    return { ok: false, status: 401, error: "missing_token" };
  }
  const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
  const token = match?.[1]?.trim() ?? "";
  if (!token || token !== secret) {
    return { ok: false, status: 401, error: "invalid_token" };
  }
  return { ok: true };
}
