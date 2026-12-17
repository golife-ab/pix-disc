import {
  BULLETIN_COLLECTION,
  normalizeBulletinRecord,
  type BulletinPublishInput,
  type BulletinRecord,
} from "@/content/bulletin";
import type { Firestore } from "firebase-admin/firestore";

export type BulletinStore = {
  list(limit?: number): Promise<BulletinRecord[]>;
  publish(input: BulletinPublishInput): Promise<BulletinRecord>;
};

export function firestoreBulletinStore(db: Firestore): BulletinStore {
  const col = db.collection(BULLETIN_COLLECTION);
  return {
    async list(limit = 32) {
      const snap = await col.limit(Math.max(1, Math.min(64, limit))).get();
      const now = new Date().toISOString();
      return snap.docs.map((doc) =>
        normalizeBulletinRecord(doc.id, (doc.data() ?? {}) as Record<string, unknown>, now),
      );
    },
    async publish(input) {
      const record: BulletinRecord = {
        uid: input.uid,
        name: input.name.trim().slice(0, 24) || "SPELARE",
        roundRatings: input.roundRatings ?? [],
        bests: input.bests ?? {},
        updatedAt: input.updatedAt,
      };
      await col.doc(input.uid).set({
        name: record.name,
        roundRatings: [...record.roundRatings],
        bests: record.bests,
        updatedAt: record.updatedAt,
      });
      return record;
    },
  };
}

export type MemoryBulletinState = { byUid: Map<string, BulletinRecord> };

export function memoryBulletinStore(
  state: MemoryBulletinState = { byUid: new Map() },
): BulletinStore {
  return {
    async list(limit = 32) {
      return [...state.byUid.values()]
        .sort((a, b) => a.uid.localeCompare(b.uid))
        .slice(0, limit);
    },
    async publish(input) {
      const record: BulletinRecord = {
        uid: input.uid,
        name: input.name.trim().slice(0, 24) || "SPELARE",
        roundRatings: input.roundRatings ?? [],
        bests: input.bests ?? {},
        updatedAt: input.updatedAt,
      };
      state.byUid.set(input.uid, record);
      return record;
    },
  };
}
