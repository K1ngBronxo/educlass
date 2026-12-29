"use client";
import { useRef, useState } from "react";
import { FILE_KINDS, sizeText, UPLOAD_ACCEPT } from "@/lib/file-kinds";
import { readFiles } from "@/lib/files";
import { problemText } from "@/lib/problem";
import { call, useLive } from "@/lib/together";
import { fetchFile, type Shelf, type StoredFile, upload } from "@/lib/uploads";
import { newId, vault } from "@/lib/vault";
import { FilePreview } from "./file-preview";
import { FileText, FileUp, MoreHorizontal } from "./icons";
import { Button, Field, IconButton, Problem, Sheet, Thinking } from "./ui";

/** Saves the original to this person's own space, and its words as notes the tutor can teach from. */
async function keepInLibrary(file: StoredFile, subjectId: string, say: (text: string) => void) {
  const id = await call<string>("fileSave", { id: file.id });
  if (vault.all("material").some((m) => m.file?.id === id)) return "It is already in your library.";
  say("Reading the file");
  const kept = { id, name: file.name, kind: file.kind, size: file.size };
  const read = await fetchFile(file)
    .then((f) => readFiles([f], say))
    .catch((err: unknown) => problemText(err));
  vault.put("material", newId(), {
    title: file.name.replace(/\.[a-z0-9]+$/i, ""),
    subjectId: subjectId || "other",
    text: typeof read === "string" ? "" : read.text,
    from: typeof read === "string" ? "note" : read.from,
    notice: typeof read === "string" ? `The file is saved, but your tutor could not read it. ${read}` : read.note,
    topicsReady: false,
    file: kept,
    createdAt: Date.now(),
  });
  return "Saved to your library.";
}

export function ClassFiles({ group, subjectId }: { group: string; subjectId: string }) {
  const { data, problem, refresh } = useLive<Shelf>("files", { group }, 60_000);
  const [folder, choose] = useState("");
  const [open, show] = useState<StoredFile | null>(null);
  const [edit, change] = useState<StoredFile | null>(null);
  const [sending, send] = useState<{ name: string; part: number } | null>(null);
  const [warning, warn] = useState("");
  const [said, say] = useState("");
  const [busy, wait] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const replacing = useRef("");
  const stop = useRef<AbortController | null>(null);

  async function take(files: File[]) {
    warn("");
    say("");
    const replace = replacing.current;
    replacing.current = "";
    try {
      for (const f of replace ? files.slice(0, 1) : files.slice(0, 10)) {
        stop.current = new AbortController();
        send({ name: f.name, part: 0 });
        await upload(f, { group, folder, replace, signal: stop.current.signal, onProgress: (part) => send({ name: f.name, part }) });
      }
      say(replace ? "File replaced." : "Shared with the group.");
    } catch (err) {
      warn(problemText(err));
    }
    send(null);
    change(null);
    await refresh();
  }
  async function act(work: () => Promise<unknown>, done = "") {
    if (busy) return;
    wait(true);
    warn("");
    try {
      const reply = await work();
      say(typeof reply === "string" ? reply : done);
      change(null);
      await refresh();
    } catch (err) {
      say("");
      warn(problemText(err));
    }
    wait(false);
  }
  const pick = (replace = "") => {
    replacing.current = replace;
    picker.current?.click();
  };

  if (!data) return <div className="p-5">{problem ? <Problem text={problem} onRetry={() => void refresh()} /> : <Thinking label="Opening files" />}</div>;
  const folders = [...new Set(data.files.map((f) => f.folder).filter(Boolean))].sort();
  const shown = data.files.filter((f) => !folder || f.folder === folder);
  return (
    <section className="grid gap-4">
      {data.canAdd && (
        <div>
          <button
            type="button"
            disabled={!!sending}
            onClick={() => pick()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void take([...e.dataTransfer.files]);
            }}
            className="press flex w-full items-center gap-4 rounded-3xl border-2 border-dashed border-edge p-5 text-left hover:border-ink hover:bg-wash disabled:opacity-60"
          >
            <FileUp className="size-8 shrink-0" />
            <span>
              <span className="block font-display text-[19px] font-semibold">Add files{folder && ` to ${folder}`}</span>
              <span className="block text-[15px] text-ink-2">PDF, Word, PowerPoint, Excel, photos or text, up to 20 MB each</span>
            </span>
          </button>
          <p className="mt-2 text-[14px] text-ink-2">
            {sizeText(data.used)} of {sizeText(data.room)} used
          </p>
        </div>
      )}
      <input
        ref={picker}
        type="file"
        multiple
        accept={UPLOAD_ACCEPT}
        className="hidden"
        aria-label="Files to add"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void take(files);
        }}
      />
      {sending && (
        <div className="rounded-2xl bg-wash p-4" role="status">
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate font-medium">{sending.name}</span>
            <span className="shrink-0 text-[15px]">{sending.part < 1 ? `${Math.round(sending.part * 100)}%` : "Checking"}</span>
          </div>
          <div className="my-3 h-2 overflow-hidden rounded-full bg-press">
            <div className="h-full rounded-full bg-gold transition-[width] duration-200" style={{ width: `${sending.part * 100}%` }} />
          </div>
          {sending.part < 1 && (
            <button type="button" className="min-h-11 text-[15px] underline" onClick={() => stop.current?.abort()}>
              Stop
            </button>
          )}
        </div>
      )}
      {warning && <Problem text={warning} />}
      <p aria-live="polite" className={said ? "rounded-2xl bg-wash px-4 py-3" : "sr-only"}>{said}</p>
      {folders.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {["", ...folders].map((f) => (
            <button key={f} type="button" aria-pressed={folder === f} onClick={() => choose(f)} className="press min-h-11 rounded-full bg-wash px-4 text-[15px] font-medium aria-pressed:bg-ink aria-pressed:text-bg">
              {f || "All files"}
            </button>
          ))}
        </div>
      )}
      {shown.length ? (
        <ul className="divide-y divide-line border-y border-line">
          {shown.map((f) => (
            <li key={f.id} className="flex items-center gap-2 py-2">
              <button type="button" onClick={() => show(f)} className="press flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl text-left">
                <FileText className="size-7 shrink-0" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{f.name}</span>
                  <span className="block truncate text-[14px] text-ink-2">
                    {FILE_KINDS[f.kind]?.name} · {sizeText(f.size)} · {f.by}
                    {f.folder && !folder && ` · ${f.folder}`}
                  </span>
                </span>
              </button>
              {f.canChange && (
                <IconButton label={`Change ${f.name}`} onClick={() => change(f)}>
                  <MoreHorizontal className="size-6" />
                </IconButton>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-2">{data.canAdd ? "Files you add stay exactly as they are. Everyone here can open and save them." : "Files your teacher shares will be here."}</p>
      )}

      <FilePreview file={open} onClose={() => show(null)}>
        {open && (
          <Button disabled={busy} onClick={() => void act(async () => { const f = open; const text = await keepInLibrary(f, subjectId, say); show(null); return text; })}>
            {busy ? "Saving" : "Save to my library"}
          </Button>
        )}
      </FilePreview>
      <Sheet open={!!edit} onClose={() => change(null)} title="Change this file">
        {edit && (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void act(() => call("fileChange", { id: edit.id, name: f.get("name"), folder: f.get("folder") }).then(() => "Saved."));
            }}
          >
            <Field label="Name" name="name" required maxLength={120} defaultValue={edit.name} />
            <Field label="Folder (optional)" name="folder" maxLength={40} defaultValue={edit.folder} placeholder="Week 3" list="folders" />
            <datalist id="folders">{folders.map((f) => <option key={f} value={f} />)}</datalist>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>Save</Button>
              <Button type="button" look="soft" disabled={busy || !!sending} onClick={() => pick(edit.id)}>Replace with a new file</Button>
              <Button
                type="button"
                look="plain"
                disabled={busy}
                onClick={() => confirm(`Delete ${edit.name}? Copies people already saved stay with them.`) && void act(() => call("fileDrop", { id: edit.id }).then(() => "File deleted."))}
              >
                Delete
              </Button>
            </div>
          </form>
        )}
      </Sheet>
    </section>
  );
}
