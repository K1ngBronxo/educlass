"use client";

import { useSyncExternalStore } from "react";
import type { Activity, Attempt, Best, Card, Chat, Material, Profile, Topic } from "./types";

/**
 * The student's data. Everything is a small record saved on the device first and
 * synced in the background, so the app works on a poor connection.
 */
export interface Kinds {
  paper: import("./studio").Paper;
  profile: Profile;
  material: Material;
  topic: Topic;
  lesson: Chat;
  chat: Chat;
  attempt: Attempt;
  card: Card;
  activity: Activity;
  best: Best;
}
export type Kind = keyof Kinds;
export type Entry<K extends Kind> = Kinds[K] & { id: string };

interface Row {
  data: unknown;
  updatedAt: number;
  deleted?: true;
}
interface Saved {
  rows: Record<string, Row>;
  dirty: string[];
  since: number;
}

const storageKey = (uid: string) => `educlass:v2:${uid}`;
const PUSH_BYTES = 1_500_000;
const PUSH_COUNT = 50;
/** Re-read a little of the past so records saved at the same moment elsewhere are not missed. */
const OVERLAP = 10_000;

class Vault {
  uid: string | null = null;
  /** The device refused to save, usually because storage is full */
  saveFailed = false;
  private rows = new Map<string, Row>();
  private dirty = new Set<string>();
  private since = 0;
  private overlap = new Map<string, number>();
  private lists = new Map<Kind, unknown[]>();
  private listeners = new Set<() => void>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private syncTimer: ReturnType<typeof setTimeout> | null = null;
  private syncing = false;
  private syncOn = false;

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };
  private emit(kinds: Iterable<Kind>) {
    for (const k of kinds) this.lists.delete(k);
    for (const fn of this.listeners) fn();
  }

  open(uid: string) {
    if (this.uid === uid) return;
    this.close();
    this.uid = uid;
    const saved = readSaved(uid);
    this.rows = new Map(Object.entries(saved.rows));
    this.dirty = new Set(saved.dirty);
    this.since = saved.since;
    this.lists.clear();
    this.emit([]);
  }

  close() {
    this.flush();
    this.uid = null;
    this.syncOn = false;
    if (this.syncTimer) clearTimeout(this.syncTimer);
    this.syncTimer = null;
    this.rows.clear();
    this.dirty.clear();
    this.since = 0;
    this.overlap.clear();
    this.lists.clear();
    this.emit([]);
  }

  get<K extends Kind>(kind: K, id: string): Entry<K> | undefined {
    return this.all(kind).find((e) => e.id === id);
  }

  all<K extends Kind>(kind: K): Entry<K>[] {
    let list = this.lists.get(kind) as Entry<K>[] | undefined;
    if (!list) {
      list = [];
      const prefix = `${kind}:`;
      for (const [key, row] of this.rows) {
        if (!row.deleted && key.startsWith(prefix)) {
          list.push({ ...(row.data as Kinds[K]), id: key.slice(prefix.length) });
        }
      }
      this.lists.set(kind, list);
    }
    return list;
  }

  put<K extends Kind>(kind: K, id: string, data: Kinds[K]) {
    if (!this.uid) return;
    const { id: _id, ...clean } = data as Kinds[K] & { id?: string };
    this.write(`${kind}:${id}`, { data: clean, updatedAt: Date.now() }, kind);
  }

  patch<K extends Kind>(kind: K, id: string, change: Partial<Kinds[K]>) {
    const current = this.get(kind, id);
    if (current) this.put(kind, id, { ...current, ...change });
  }

  remove(kind: Kind, id: string) {
    if (this.rows.has(`${kind}:${id}`)) {
      this.write(`${kind}:${id}`, { data: null, updatedAt: Date.now(), deleted: true }, kind);
    }
  }

  private write(key: string, row: Row, kind: Kind) {
    // Always move forward, even if this device's clock is behind the last writer's.
    const prev = this.rows.get(key);
    if (prev && row.updatedAt <= prev.updatedAt) row.updatedAt = prev.updatedAt + 1;
    this.rows.set(key, row);
    this.dirty.add(key);
    this.emit([kind]);
    this.saveSoon();
    if (this.syncOn) this.syncSoon(2500);
  }

  private saveSoon() {
    this.saveTimer ??= setTimeout(() => this.flush(), 250);
  }

  flush() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    else return;
    this.saveTimer = null;
    if (!this.uid) return;
    const saved: Saved = { rows: Object.fromEntries(this.rows), dirty: [...this.dirty], since: this.since };
    let failed = false;
    try {
      localStorage.setItem(storageKey(this.uid), JSON.stringify(saved));
    } catch {
      failed = true;
    }
    if (failed !== this.saveFailed) {
      this.saveFailed = failed;
      this.emit([]);
    }
  }

  /** Moves work done before signing in into the account that is now open. */
  adopt(fromUid: string) {
    if (!this.uid || fromUid === this.uid) return;
    const from = readSaved(fromUid);
    const kinds = new Set<Kind>();
    for (const [key, row] of Object.entries(from.rows)) {
      if (row.deleted || this.rows.has(key)) continue; // the account's own version wins
      this.rows.set(key, row);
      this.dirty.add(key);
      kinds.add(key.split(":")[0] as Kind);
    }
    this.emit(kinds);
    this.saveSoon();
    this.flush();
    if (!this.saveFailed) localStorage.removeItem(storageKey(fromUid));
  }

  /** Removes everything this device holds for the open student. */
  erase() {
    const uid = this.uid;
    this.close();
    if (uid) localStorage.removeItem(storageKey(uid));
  }

  async startSync() {
    this.syncOn = true;
    await this.sync();
  }

  private syncSoon(ms: number) {
    if (this.syncTimer) clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => void this.sync(), ms);
  }

  async sync(): Promise<boolean> {
    const uid = this.uid;
    if (!this.syncOn || !uid) return false;
    if (this.syncing) {
      this.syncSoon(3000);
      return false;
    }
    this.syncing = true;
    try {
      let more = true;
      while (more) {
        const sent: [string, number][] = [];
        const changes = [];
        let size = 0;
        for (const key of this.dirty) {
          const row = this.rows.get(key);
          if (!row) continue;
          const data = JSON.stringify(row.data);
          if (changes.length && (size + data.length > PUSH_BYTES || changes.length >= PUSH_COUNT)) break;
          size += data.length;
          sent.push([key, row.updatedAt]);
          changes.push({ key, data, updatedAt: row.updatedAt, deleted: Boolean(row.deleted) });
        }
        const res = await fetch("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ changes, known: [...this.overlap].slice(-100), since: Math.max(0, this.since - OVERLAP) }),
        });
        if (this.uid !== uid) return false;
        if (!res.ok) throw new Error(`Sync failed (${res.status})`);
        const body = (await res.json()) as {
          enabled: boolean;
          records?: { key: string; data: string; updatedAt: number; deleted: boolean; syncedAt: number }[];
        };
        if (!body.enabled) {
          this.syncOn = false;
          return false;
        }
        if (this.uid !== uid) return false;
        const previousSince = this.since;
        for (const [key, at] of sent) if (this.rows.get(key)?.updatedAt === at) this.dirty.delete(key);
        const changed = new Set<Kind>();
        for (const r of body.records ?? []) {
          this.since = Math.max(this.since, r.syncedAt);
          this.overlap.set(r.key, r.updatedAt);
          const mine = this.rows.get(r.key);
          if (mine && mine.updatedAt >= r.updatedAt) continue;
          this.rows.set(r.key, {
            data: JSON.parse(r.data),
            updatedAt: r.updatedAt,
            ...(r.deleted ? { deleted: true as const } : {}),
          });
          this.dirty.delete(r.key);
          changed.add(r.key.split(":")[0] as Kind);
        }
        while (this.overlap.size > 100) this.overlap.delete(this.overlap.keys().next().value!);
        if (changed.size) this.emit(changed);
        if (sent.length || changed.size || previousSince !== this.since) this.saveSoon();
        more = sent.length > 0 && this.dirty.size > 0;
      }
      return true;
    } catch {
      // Offline or a server hiccup. The changes stay marked and go out next time.
      if (this.uid === uid) this.syncSoon(30_000);
      return false;
    } finally {
      this.syncing = false;
    }
  }
}

function readSaved(uid: string): Saved {
  try {
    const raw = localStorage.getItem(storageKey(uid));
    if (raw) return { rows: {}, dirty: [], since: 0, ...(JSON.parse(raw) as Partial<Saved>) };
  } catch {}
  return { rows: {}, dirty: [], since: 0 };
}

export const vault = new Vault();

const EMPTY: never[] = [];

/** All records of one kind. The array only changes when a record of that kind does. */
export function useAll<K extends Kind>(kind: K): Entry<K>[] {
  return useSyncExternalStore(
    vault.subscribe,
    () => vault.all(kind),
    () => EMPTY,
  );
}

export function useOne<K extends Kind>(kind: K, id: string): Entry<K> | undefined {
  return useAll(kind).find((e) => e.id === id);
}

export function useSaveFailed(): boolean {
  return useSyncExternalStore(
    vault.subscribe,
    () => vault.saveFailed,
    () => false,
  );
}

export const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);
