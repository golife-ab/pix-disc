import { NextResponse } from "next/server";
import { fullShopStock } from "@/content/shop-stock";
import { getAdminHandles } from "@/server/firebase-admin";
import { firestoreStockStore } from "@/server/shop/stock-store";

export const runtime = "nodejs";

/** Shared shop stock (read). Soft-fails to full catalog stock without Admin. */
export async function GET(): Promise<Response> {
  const admin = getAdminHandles();
  if (!admin) {
    const stub = fullShopStock(new Date().toISOString(), null);
    return NextResponse.json({
      ok: true,
      stub: true,
      stock: { ...stub.counts },
      refilledForDate: stub.refilledForDate,
    });
  }

  const stock = await firestoreStockStore(admin.firestore).readStock();
  return NextResponse.json({
    ok: true,
    stub: false,
    stock: { ...stock.counts },
    refilledForDate: stock.refilledForDate,
  });
}
