import type { ShopItemId, ShopWallet } from "@/content/shop";
import { normalizeWallet } from "@/content/shop";
import { fullShopStock, type ShopStockCounts } from "@/content/shop-stock";
import type { RoundScorecard } from "@/game/sim/scorecard";

export type WalletApiResult =
  | {
      ok: true;
      wallet: ShopWallet;
      amount?: number;
      duplicate?: boolean;
      seeded?: boolean;
      itemId?: ShopItemId;
      price?: number;
      message?: string;
      stock?: ShopStockCounts;
    }
  | {
      ok: false;
      error: string;
      status: number;
      message?: string;
      wallet?: ShopWallet;
      stock?: ShopStockCounts;
    };

export type ShopStockApiResult =
  | { ok: true; stock: ShopStockCounts; stub: boolean; refilledForDate: string | null }
  | { ok: false; error: string; status: number };

export type IdTokenProvider = () => Promise<string | null>;

async function postWallet(
  path: string,
  token: string,
  body?: unknown,
): Promise<WalletApiResult> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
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
    const error = typeof data.error === "string" ? data.error : "request_failed";
    return {
      ok: false,
      error,
      status: response.status,
      message: typeof data.message === "string" ? data.message : undefined,
      wallet: parseOptionalWallet(data.wallet),
      stock: parseOptionalStock(data.stock),
    };
  }

  const wallet = parseOptionalWallet(data.wallet);
  if (!wallet) {
    return { ok: false, error: "bad_wallet", status: response.status };
  }

  return {
    ok: true,
    wallet,
    amount: typeof data.amount === "number" ? data.amount : undefined,
    duplicate: data.duplicate === true,
    seeded: data.seeded === true,
    itemId: typeof data.itemId === "string" ? (data.itemId as ShopItemId) : undefined,
    price: typeof data.price === "number" ? data.price : undefined,
    message: typeof data.message === "string" ? data.message : undefined,
    stock: parseOptionalStock(data.stock),
  };
}

function parseOptionalWallet(rawWallet: unknown): ShopWallet | undefined {
  if (!rawWallet || typeof rawWallet !== "object") return undefined;
  const walletFields = rawWallet as Record<string, unknown>;
  return normalizeWallet({
    klirr: typeof walletFields.klirr === "number" ? walletFields.klirr : undefined,
    owned: Array.isArray(walletFields.owned) ? walletFields.owned.map(String) : undefined,
    bagSlots: typeof walletFields.bagSlots === "number" ? walletFields.bagSlots : undefined,
  });
}

function parseOptionalStock(raw: unknown): ShopStockCounts | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const normalized = fullShopStock(new Date().toISOString(), null);
  const counts = { ...normalized.counts };
  for (const key of Object.keys(counts) as ShopItemId[]) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value === "number" && Number.isFinite(value)) {
      counts[key] = Math.max(0, Math.floor(value));
    }
  }
  return counts;
}

/** Seed start package on the server (60 Klirr / 5 slots). No-op soft-fail without Admin. */
export async function ensureServerWallet(getToken: IdTokenProvider): Promise<WalletApiResult> {
  const token = await getToken();
  if (!token) return { ok: false, error: "no_token", status: 401 };
  return postWallet("/api/wallet/ensure", token);
}

/**
 * Ask the server to recompute Klirr from the score log (server pars).
 * Practice / offline callers should skip — returns ok:false.
 */
export async function settleServerRound(
  getToken: IdTokenProvider,
  card: RoundScorecard,
  roundId: string,
): Promise<WalletApiResult> {
  if (!card.finishedAt || card.courseId === "practice") {
    return { ok: false, error: "practice", status: 400 };
  }
  const token = await getToken();
  if (!token) return { ok: false, error: "no_token", status: 401 };
  return postWallet("/api/wallet/settle", token, {
    courseId: card.courseId,
    finishedAt: card.finishedAt,
    roundId,
    holes: card.holes.map((hole) => ({ hole: hole.hole, strokes: hole.strokes })),
  });
}

export function makeRoundId(courseId: string, finishedAt: string, uid: string): string {
  const stamp = finishedAt.replace(/[^0-9A-Za-z]/g, "").slice(0, 20);
  const course = courseId.replace(/[^0-9A-Za-z_-]/g, "").slice(0, 24);
  const who = uid.slice(0, 12);
  return `${course}_${stamp}_${who}`.slice(0, 64);
}

/**
 * Ask Admin to buy a catalog item (Fas 5). Soft-fails with admin_unavailable without secrets.
 */
export async function buyServerShopItem(
  getToken: IdTokenProvider,
  itemId: ShopItemId,
): Promise<WalletApiResult> {
  const token = await getToken();
  if (!token) return { ok: false, error: "no_token", status: 401 };
  return postWallet("/api/shop/buy", token, { itemId });
}

/** Shared shop stock (GET). Without Admin the API returns a full-stock stub. */
export async function fetchShopStock(): Promise<ShopStockApiResult> {
  let response: Response;
  try {
    response = await fetch("/api/shop/stock", { method: "GET" });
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
  const stock = parseOptionalStock(data.stock);
  if (!stock) return { ok: false, error: "bad_stock", status: response.status };
  return {
    ok: true,
    stock,
    stub: data.stub === true,
    refilledForDate: typeof data.refilledForDate === "string" ? data.refilledForDate : null,
  };
}
