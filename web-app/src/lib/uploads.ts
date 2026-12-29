"use client";

import { FILE_KINDS, fileName, kindFromName, MAX_UPLOAD } from "./file-kinds";
import { TutorProblem } from "./problem";

export interface StoredFile {
  id: string;
  name: string;
  kind: string;
  size: number;
  folder: string;
  at: number;
  by: string;
  canChange: boolean;
}
export interface Shelf {
  canAdd: boolean;
  used: number;
  room: number;
  files: StoredFile[];
}

const OFFLINE = "You seem to be offline. Try again when you are connected.";

async function ask<T>(body: object, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch("/api/files", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch {
    throw new TutorProblem(signal?.aborted ? "Upload stopped." : OFFLINE);
  }
  const reply = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !reply) throw new TutorProblem(reply?.error ?? "Something went wrong. Try again.");
  return reply;
}

/** Sends one file and reports how much has gone, from 0 to 1. Only the browser's older request can report that. */
export async function upload(
  file: File,
  { group = "", folder = "", replace = "", onProgress, signal }: { group?: string; folder?: string; replace?: string; onProgress?: (part: number) => void; signal?: AbortSignal } = {},
): Promise<{ id: string; name: string; kind: string; size: number }> {
  const name = fileName(file.name);
  const kind = kindFromName(name);
  if (!kind) throw new TutorProblem("Use a PDF, Word, PowerPoint, Excel, photo or text file.");
  if (file.size > MAX_UPLOAD) throw new TutorProblem("That file is over 20 MB. Try a smaller one.");
  if (!file.size) throw new TutorProblem("That file is empty.");
  const { url } = await ask<{ url: string }>({ step: "start", name, size: file.size, group, replace }, signal);
  const storage = await new Promise<string>((done, fail) => {
    const x = new XMLHttpRequest();
    x.open("POST", url);
    x.setRequestHeader("Content-Type", FILE_KINDS[kind].mime);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    x.onload = () => {
      try {
        const id = (JSON.parse(x.responseText) as { storageId?: string }).storageId;
        if (x.status < 300 && id) return done(id);
      } catch {}
      fail(new TutorProblem("The upload did not finish. Try again."));
    };
    x.onerror = () => fail(new TutorProblem("The connection dropped before the file finished. Try again."));
    x.onabort = () => fail(new TutorProblem("Upload stopped."));
    signal?.addEventListener("abort", () => x.abort());
    x.send(file);
  });
  onProgress?.(1);
  const { id } = await ask<{ id: string }>({ step: "finish", storage, name, group, folder, replace });
  return { id, name, kind, size: file.size };
}

export async function fetchFile(file: { id: string; name: string; kind: string }): Promise<File> {
  let res: Response;
  try {
    res = await fetch(`/api/files/${file.id}`);
  } catch {
    throw new TutorProblem(OFFLINE);
  }
  if (!res.ok) throw new TutorProblem(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "We could not open that file.");
  return new File([await res.blob()], file.name, { type: FILE_KINDS[file.kind]?.mime });
}
