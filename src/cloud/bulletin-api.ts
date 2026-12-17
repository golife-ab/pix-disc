import type { ProfileBests } from "@/profile/profile";
import type { LeaderboardRow } from "@/game/sim/leaderboard";

export type BulletinListResult =
  | { ok: true; rows: LeaderboardRow[]; stub: boolean }
  | { ok: false; error: string; status: number };

export type BulletinPublishResult =
  | { ok: true; row: LeaderboardRow }
  | { ok: false; error: string; status: number; message?: string };

export type IdTokenProvider = () => Promise<string | null>;

function parseRows(raw: unknown): LeaderboardRow[] {
  if (!Array.isArray(raw)) return [];
  const rows: LeaderboardRow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    if (typeof row.rank !== "number") continue;
    if (typeof row.name !== "string") continue;
    if (typeof row.ratingLabel !== "string") continue;
    if (typeof row.bestLabel !== "string") continue;
    rows.push({
      rank: Math.floor(row.rank),
      name: row.name,
      ratingLabel: row.ratingLabel,
      bestLabel: row.bestLabel,
    });
  }
  return rows;
}

/** Shared anslagstavla GET. Without Admin the API returns an empty stub. */
export async function fetchBulletinBoard(): Promise<BulletinListResult> {
  let response: Response;
  try {
    response = await fetch("/api/bulletin", { method: "GET" });
  } catch {
    return { ok: false, error: "network", status: 0 };
  }
  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    return { ok: false, error: "bad_json", status: response.status };
  }
  const data = json as Record<string, unknown>;
  if (!response.ok || data.ok !== true) {
    const error = typeof data.error === "string" ? data.error : "request_failed";
    return { ok: false, error, status: response.status };
  }
  return {
    ok: true,
    rows: parseRows(data.rows),
    stub: data.stub === true,
  };
}

/** Publish own board row (Bearer). Soft-fails with admin_unavailable without secrets. */
export async function publishBulletinBoard(
  getToken: IdTokenProvider,
  input: { name: string; roundRatings?: number[]; bests?: ProfileBests },
): Promise<BulletinPublishResult> {
  const token = await getToken();
  if (!token) return { ok: false, error: "no_token", status: 401 };

  let response: Response;
  try {
    response = await fetch("/api/bulletin", {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        name: input.name,
        roundRatings: input.roundRatings ?? [],
        bests: input.bests ?? {},
      }),
    });
  } catch {
    return { ok: false, error: "network", status: 0 };
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    return { ok: false, error: "bad_json", status: response.status };
  }
  const data = json as Record<string, unknown>;
  if (!response.ok || data.ok !== true) {
    return {
      ok: false,
      error: typeof data.error === "string" ? data.error : "request_failed",
      status: response.status,
      message: typeof data.message === "string" ? data.message : undefined,
    };
  }
  const rows = parseRows([data.row]);
  const row = rows[0];
  if (!row) return { ok: false, error: "bad_row", status: response.status };
  return { ok: true, row };
}
