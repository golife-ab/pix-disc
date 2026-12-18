import type { RtdbClient } from "@/cloud/lobby-rtdb";

type Tree = Record<string, unknown>;

export type MemoryRtdb = RtdbClient & {
  root: Tree;
  /** Test helper: run queued onDisconnect clears. */
  flushDisconnect(): Promise<void>;
};

/** In-memory RTDB with nested paths + `on()` — mirrors Firebase merge semantics. */
export function createMemoryRtdb(): MemoryRtdb {
  const root: Tree = {};
  const listeners = new Map<string, Set<(value: unknown) => void>>();

  function parts(path: string): string[] {
    return path.split("/").filter(Boolean);
  }

  function getAt(path: string): unknown {
    let cur: unknown = root;
    for (const part of parts(path)) {
      if (!cur || typeof cur !== "object") return null;
      cur = (cur as Tree)[part];
    }
    return cur === undefined ? null : cur;
  }

  function setAt(path: string, value: unknown) {
    const segs = parts(path);
    if (segs.length === 0) return;
    let cur = root;
    for (let i = 0; i < segs.length - 1; i += 1) {
      const part = segs[i]!;
      const next = cur[part];
      if (!next || typeof next !== "object" || Array.isArray(next)) {
        cur[part] = {};
      }
      cur = cur[part] as Tree;
    }
    const last = segs[segs.length - 1]!;
    if (value === null) delete cur[last];
    else cur[last] = value;
  }

  function notify(path: string) {
    const segs = parts(path);
    for (let len = segs.length; len >= 1; len -= 1) {
      const prefix = segs.slice(0, len).join("/");
      const cbs = listeners.get(prefix);
      if (!cbs) continue;
      const value = getAt(prefix);
      for (const cb of [...cbs]) cb(value);
    }
  }

  const disconnectClears = new Set<string>();

  return {
    root,
    async get(path) {
      return getAt(path);
    },
    async update(path, changes) {
      for (const [key, value] of Object.entries(changes)) setAt(`${path}/${key}`, value);
      for (const key of Object.keys(changes)) notify(`${path}/${key}`);
    },
    async set(path, value) {
      setAt(path, value);
      notify(path);
    },
    on(path, cb) {
      let set = listeners.get(path);
      if (!set) {
        set = new Set();
        listeners.set(path, set);
      }
      set.add(cb);
      cb(getAt(path));
      return () => {
        set!.delete(cb);
        if (set!.size === 0) listeners.delete(path);
      };
    },
    async onDisconnectClear(path) {
      disconnectClears.add(path);
    },
    async flushDisconnect() {
      for (const path of [...disconnectClears]) {
        setAt(path, null);
        notify(path);
      }
      disconnectClears.clear();
    },
  };
}
