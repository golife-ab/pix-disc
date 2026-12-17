import { PROFILE_COLLECTION } from "@/cloud/firestore-paths";
import { START_BAG_SLOTS, START_KLIRR, type ShopWallet } from "@/content/shop";
import { ensureStartPackage } from "@/server/wallet/ensure";
import type { Firestore } from "firebase-admin/firestore";

export const WALLET_LEDGER_COLLECTION = "walletLedger";

export type WalletDoc = {
  klirr: number;
  owned: string[];
  bagSlots: number;
  updatedAt: string;
};

export type LedgerEntry = {
  courseId: string;
  amount: number;
  finishedAt: string;
  paidAt: string;
};

export type WalletStore = {
  readWallet(uid: string): Promise<WalletDoc | null>;
  writeWallet(uid: string, wallet: ShopWallet, updatedAt: string): Promise<void>;
  readLedger(uid: string, roundId: string): Promise<LedgerEntry | null>;
  writeLedger(uid: string, roundId: string, entry: LedgerEntry): Promise<void>;
};

function asWalletDoc(data: Record<string, unknown> | undefined): WalletDoc | null {
  if (!data) return null;
  const klirr = typeof data.klirr === "number" ? data.klirr : undefined;
  const bagSlots = typeof data.bagSlots === "number" ? data.bagSlots : undefined;
  const owned = Array.isArray(data.owned) ? data.owned.map(String) : undefined;
  if (klirr === undefined && bagSlots === undefined && owned === undefined) return null;
  return {
    klirr: klirr ?? START_KLIRR,
    owned: owned ?? [],
    bagSlots: bagSlots ?? START_BAG_SLOTS,
    updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : new Date(0).toISOString(),
  };
}

export function firestoreWalletStore(db: Firestore): WalletStore {
  return {
    async readWallet(uid) {
      const snap = await db.collection(PROFILE_COLLECTION).doc(uid).get();
      if (!snap.exists) return null;
      return asWalletDoc(snap.data() as Record<string, unknown> | undefined);
    },
    async writeWallet(uid, wallet, updatedAt) {
      await db.collection(PROFILE_COLLECTION).doc(uid).set(
        {
          profileId: uid,
          klirr: wallet.klirr,
          owned: [...wallet.owned],
          bagSlots: wallet.bagSlots,
          updatedAt,
        },
        { merge: true },
      );
    },
    async readLedger(uid, roundId) {
      const snap = await db
        .collection(WALLET_LEDGER_COLLECTION)
        .doc(uid)
        .collection("rounds")
        .doc(roundId)
        .get();
      if (!snap.exists) return null;
      const data = snap.data() as Record<string, unknown> | undefined;
      if (!data) return null;
      if (typeof data.courseId !== "string" || typeof data.amount !== "number") return null;
      if (typeof data.finishedAt !== "string" || typeof data.paidAt !== "string") return null;
      return {
        courseId: data.courseId,
        amount: data.amount,
        finishedAt: data.finishedAt,
        paidAt: data.paidAt,
      };
    },
    async writeLedger(uid, roundId, entry) {
      await db
        .collection(WALLET_LEDGER_COLLECTION)
        .doc(uid)
        .collection("rounds")
        .doc(roundId)
        .set(entry);
    },
  };
}

export type MemoryWalletState = {
  wallets: Map<string, WalletDoc>;
  ledger: Map<string, LedgerEntry>;
};

export function memoryWalletStore(state: MemoryWalletState = { wallets: new Map(), ledger: new Map() }): WalletStore {
  return {
    async readWallet(uid) {
      return state.wallets.get(uid) ?? null;
    },
    async writeWallet(uid, wallet, updatedAt) {
      state.wallets.set(uid, {
        klirr: wallet.klirr,
        owned: [...wallet.owned],
        bagSlots: wallet.bagSlots,
        updatedAt,
      });
    },
    async readLedger(uid, roundId) {
      return state.ledger.get(`${uid}:${roundId}`) ?? null;
    },
    async writeLedger(uid, roundId, entry) {
      state.ledger.set(`${uid}:${roundId}`, entry);
    },
  };
}

export async function ensureWalletOnStore(
  store: WalletStore,
  uid: string,
  now: string,
): Promise<{ wallet: ShopWallet; seeded: boolean }> {
  const existing = await store.readWallet(uid);
  const { wallet, seeded } = ensureStartPackage(existing);
  if (seeded || !existing) {
    await store.writeWallet(uid, wallet, now);
  }
  return { wallet, seeded: seeded || !existing };
}
