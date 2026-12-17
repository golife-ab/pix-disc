import { NextResponse } from "next/server";
import { verifyBearerAuth } from "@/server/auth-bearer";
import { listBulletin, publishBulletin } from "@/server/bulletin/service";
import { firestoreBulletinStore } from "@/server/bulletin/store";
import { getAdminHandles } from "@/server/firebase-admin";

export const runtime = "nodejs";

/** Shared anslagstavla (Fas 6). Soft-fails to empty stub without Admin. */
export async function GET(): Promise<Response> {
  const admin = getAdminHandles();
  const result = await listBulletin(admin ? firestoreBulletinStore(admin.firestore) : null, 8);
  return NextResponse.json({
    ok: true,
    stub: result.stub,
    rows: result.rows,
  });
}

/** Publish own board row (Bearer). Soft-fail without Admin secrets. */
export async function POST(request: Request): Promise<Response> {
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

  const result = await publishBulletin(
    firestoreBulletinStore(admin.firestore),
    auth.uid,
    body,
    new Date().toISOString(),
  );

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error, message: result.message },
      { status: result.status },
    );
  }

  return NextResponse.json({
    ok: true,
    row: result.row,
    record: {
      uid: result.record.uid,
      name: result.record.name,
      roundRatings: result.record.roundRatings,
      bests: result.record.bests,
      updatedAt: result.record.updatedAt,
    },
  });
}
