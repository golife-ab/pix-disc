import { NextResponse } from "next/server";
import { verifyBearerAuth } from "@/server/auth-bearer";
import { getAdminHandles } from "@/server/firebase-admin";
import { buyItemOnStore } from "@/server/shop/buy-service";
import { firestoreStockStore } from "@/server/shop/stock-store";
import { firestoreWalletStore } from "@/server/wallet/store";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  // Soft-fail before auth when Admin secrets are missing (local/CI/prod until bound).
  // Use 200 so Chromium does not log "Failed to load resource: 503".
  if (!getAdminHandles()) {
    return NextResponse.json({ ok: false, error: "admin_unavailable" }, { status: 200 });
  }

  const auth = await verifyBearerAuth(request.headers.get("authorization"));
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
  }

  const admin = getAdminHandles();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "admin_unavailable" }, { status: 200 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  const itemId =
    body && typeof body === "object" && "itemId" in body && typeof (body as { itemId: unknown }).itemId === "string"
      ? (body as { itemId: string }).itemId
      : null;
  if (!itemId) {
    return NextResponse.json({ ok: false, error: "bad_body" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const result = await buyItemOnStore(
    firestoreWalletStore(admin.firestore),
    firestoreStockStore(admin.firestore),
    auth.uid,
    itemId,
    now,
  );

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: result.error,
        message: result.message,
        wallet: result.wallet
          ? {
              klirr: result.wallet.klirr,
              owned: [...result.wallet.owned],
              bagSlots: result.wallet.bagSlots,
            }
          : undefined,
        stock: result.stock ? { ...result.stock.counts } : undefined,
      },
      { status: result.status },
    );
  }

  return NextResponse.json({
    ok: true,
    itemId: result.itemId,
    price: result.price,
    message: result.message,
    wallet: {
      klirr: result.wallet.klirr,
      owned: [...result.wallet.owned],
      bagSlots: result.wallet.bagSlots,
    },
    stock: { ...result.stock.counts },
  });
}
