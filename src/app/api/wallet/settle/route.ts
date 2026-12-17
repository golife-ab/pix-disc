import { NextResponse } from "next/server";
import { verifyBearerAuth } from "@/server/auth-bearer";
import { getAdminHandles } from "@/server/firebase-admin";
import { parseScoreLog } from "@/server/wallet/parse-body";
import { settleRoundOnStore } from "@/server/wallet/settle-service";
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

  const log = parseScoreLog(body);
  if (!log) {
    return NextResponse.json({ ok: false, error: "bad_body" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const result = await settleRoundOnStore(
    firestoreWalletStore(admin.firestore),
    auth.uid,
    log,
    now,
  );

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    ok: true,
    amount: result.amount,
    duplicate: result.duplicate,
    wallet: {
      klirr: result.wallet.klirr,
      owned: [...result.wallet.owned],
      bagSlots: result.wallet.bagSlots,
    },
  });
}
