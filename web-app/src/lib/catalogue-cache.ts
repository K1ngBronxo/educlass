import type { files } from "../data/curriculum";
import type { Index } from "./resource-index";

// Only public portal metadata lives here. One bounded record, replaced on refresh.
type Entry = { time: number; rows: typeof files };
let memory: Entry | undefined;
async function store(value?: Entry): Promise<Entry | undefined> {
  if (value) memory = value;
  else if (memory) return memory;
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("educlass-public", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("catalogue");
    open.onerror = open.onblocked = () => reject(new Error("Cache unavailable"));
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("catalogue", value ? "readwrite" : "readonly");
      const table = tx.objectStore("catalogue");
      const request = value ? table.put(value, "latest") : table.get("latest");
      tx.oncomplete = () => resolve(value ?? request.result);
      tx.onabort = tx.onerror = () => reject(tx.error);
      db.close();
    };
  });
}

export async function loadCatalogue(signal: AbortSignal, update: (rows: typeof files) => void) {
  const cached = await store().catch(() => undefined);
  if (signal.aborted) return;
  if (cached && Date.now() - cached.time < 7 * 86400000) {
    memory = cached;
    update(cached.rows);
    if (Date.now() - cached.time < 3600000) return;
  }
  const res = await fetch("/api/curriculum?index=1", { signal });
  if (!res.ok) return;
  const rows: typeof files = await res.json();
  if (!signal.aborted && Array.isArray(rows) && (rows.length || !cached) && rows.length <= 10000) {
    update(rows);
    await store({ time: Date.now(), rows }).catch(() => {});
  }
}
export function prepareIndex(terms: string[][], ready: (index: Index) => void) {
  try {
    const worker = new Worker(new URL("./catalogue.worker.ts", import.meta.url));
    worker.onmessage = ({ data }) => {
      ready(data);
      worker.terminate();
    };
    worker.onerror = () => worker.terminate();
    worker.postMessage(terms);
    return () => worker.terminate();
  } catch {
    /* findResources still searches the original terms */
  }
}
