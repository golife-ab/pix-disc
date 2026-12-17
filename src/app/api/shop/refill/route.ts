import { NextResponse } from "next/server";
import { verifyCronAuth } from "@/server/cron-auth";
import { getAdminHandles } from "@/server/firebase-admin";
import { refillStockOnStore } from "@/server/shop/refill-service";
import { firestoreStockStore } from "@/server/shop/stock-store";

export const runtime = "nodejs";

/**
 * Vercel Cron → morning refill (06:00 Europe/Stockholm).
 * Auth: Bearer CRON_SECRET. Query `?force=1` for manual full refill outside the hour.
 */
export async function GET(request: Request): Promise<Response> {
  return refill(request);
}

export async function POST(request: Request): Promise<Response> {
  return refill(request);
}

async function refill(request: Request): Promise<Response> {
  const cron = verifyCronAuth(request.headers.get("authorization"));
  if (!cron.ok) {
    return NextResponse.json({ ok: false, error: cron.error }, { status: cron.status });
  }

  if (!getAdminHandles()) {
    return NextResponse.json({ ok: false, error: "admin_unavailable" }, { status: 200 });
  }

  const admin = getAdminHandles();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "admin_unavailable" }, { status: 200 });
  }

  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";
  const now = new Date().toISOString();
  const result = await refillStockOnStore(firestoreStockStore(admin.firestore), now, { force });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    ok: true,
    skipped: result.skipped,
    reason: result.reason,
    forDate: result.forDate,
    stock: { ...result.stock.counts },
    refilledForDate: result.stock.refilledForDate,
  });
}
