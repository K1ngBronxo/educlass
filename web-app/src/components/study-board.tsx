"use client";

import { useState } from "react";
import { call, useLive, type Group } from "@/lib/together";
import { newId, useAll, vault } from "@/lib/vault";
import { problemText } from "@/lib/tutor";
import { Button, Field, Problem, SelectField, Sheet, Thinking } from "./ui";
import { Face } from "./face";
import { Bulb, FileText, ArrowRight, Plus } from "./icons";

const kinds = { question: "Question", note: "Note", resource: "Resource" };
type Kind = keyof typeof kinds;
type Message = { id: string; uid: string; avatar: string; name: string; mine: boolean; teacher: boolean; reported: boolean; at: number; text: string };
type Post = Message & { title: string; kind: Kind; replies: Message[] };
const icons = { question: Bulb, note: FileText, resource: ArrowRight };

export function StudyBoard({ group }: { group: Group }) {
  const { data, problem, refresh } = useLive<Post[]>("board", { group: group.id }, 10000);
  const [filter, choose] = useState<Kind | "all">("all");
  const [writing, compose] = useState(false);
  const [issue, warn] = useState("");
  const posts = data?.filter((p) => filter === "all" || filter === p.kind);
  function author(m: Message) {
    const remove = m.mine || group.admin;
    return (
      <div className="flex items-center justify-between gap-2 text-sm text-ink-2">
        <Face code={m.avatar} seed={m.uid} className="size-9" />
        <span className="min-w-0 flex-1 wrap-anywhere">
          {m.name}
          {m.teacher ? " · Teacher" : ""} · {new Date(m.at).toLocaleDateString()}
          {m.reported ? " · Reported" : ""}
        </span>
        <button
          className="min-h-11 shrink-0 underline"
          onClick={async () => {
            if (!confirm(remove ? "Delete this contribution and any replies?" : "Hide this contribution and flag it for group admins?"))
              return;
            try {
              warn("");
              await call("dropMessage", { message: m.id });
              await refresh();
            } catch (e) {
              warn(problemText(e));
            }
          }}
        >
          {remove ? "Delete" : "Report"}
        </button>
      </div>
    );
  }
  return (
    <section className="min-h-0 flex-1 overflow-y-auto px-4 pb-14">
      <div className="flex items-center justify-between py-3">
        <h2 className="text-xl">Study board</h2>
        <Button onClick={() => compose(true)}>
          <Plus className="size-4" />
          New post
        </Button>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", "question", "note", "resource"] as const).map((k) => (
          <button
            key={k}
            aria-pressed={filter === k}
            onClick={() => choose(k)}
            className="press min-h-10 rounded-full bg-wash px-3 text-sm aria-pressed:bg-ink aria-pressed:text-bg"
          >
            {k === "all" ? "All" : kinds[k] + "s"}
          </button>
        ))}
      </div>
      {(issue || problem) && (
        <Problem
          text={issue || problem}
          onRetry={() => {
            warn("");
            void refresh();
          }}
        />
      )}
      {!data && !problem && <Thinking label="Opening board" />}
      {posts?.length === 0 && (
        <div className="rounded-3xl border border-line bg-linear-to-br from-gold-wash to-wash p-6">
          <Bulb className="mb-4 size-10" />
          <h3 className="text-xl">What are you working on?</h3>
          <p className="mt-2 text-ink-2">Ask about a tricky step, share a note from your library or recommend a learning resource.</p>
        </div>
      )}
      {posts?.map((p) => {
        const Icon = icons[p.kind];
        return (
          <article key={p.id} className="mb-4 rounded-3xl border border-line p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Icon className="size-6" />
              {kinds[p.kind]}
            </div>
            <h3 className="mt-3 text-xl wrap-anywhere">{p.title}</h3>
            {author(p)}
            {p.kind === "resource" ? (
              <a
                href={p.text}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="block break-all underline underline-offset-4"
              >
                {p.text} ↗
              </a>
            ) : (
              <p className="whitespace-pre-wrap wrap-anywhere">{p.text}</p>
            )}
            {p.kind === "note" && <Save post={p} subjectId={group.subjectId} />}
            <details className="mt-4 border-t border-line pt-3">
              <summary className="cursor-pointer font-semibold">
                {p.replies.length ? p.replies.length + " " + (p.replies.length === 1 ? "reply" : "replies") : "Write a reply"}
              </summary>
              {p.replies.map((r) => (
                <div className="mt-3 rounded-2xl bg-wash px-4 pb-4" key={r.id}>
                  {author(r)}
                  <p className="whitespace-pre-wrap wrap-anywhere">{r.text}</p>
                </div>
              ))}
              <Composer group={group} thread={p.id} done={() => void refresh()} />
            </details>
          </article>
        );
      })}
      {data?.length === 30 && <p className="text-sm text-ink-2">Showing the latest 30 discussions.</p>}
      <Sheet open={writing} onClose={() => compose(false)} title="Post to the board">
        {writing && (
          <Composer
            group={group}
            initial={filter === "all" ? "question" : filter}
            done={() => {
              choose("all");
              compose(false);
              void refresh();
            }}
          />
        )}
      </Sheet>
    </section>
  );
}

function Save({ post, subjectId }: { post: Post; subjectId: string }) {
  const [saved, set] = useState(false);
  return (
    <Button
      look="soft"
      className="mt-3"
      disabled={saved}
      onClick={() => {
        vault.put("material", newId(), {
          subjectId: subjectId || "other",
          text: post.text,
          title: post.title,
          from: "note",
          topicsReady: false,
          createdAt: Date.now(),
        });
        set(true);
      }}
    >
      {saved ? "Saved to library" : "Save to library"}
    </Button>
  );
}
function Composer({ group, thread, initial = "question", done }: { group: Group; thread?: string; initial?: Kind; done: () => void }) {
  const notes = useAll("material");
  const [kind, setKind] = useState(initial);
  const [title, name] = useState("");
  const [text, edit] = useState("");
  const [busy, wait] = useState(false);
  const [problem, warn] = useState("");
  return (
    <form
      className="mt-4 grid gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        wait(true);
        warn("");
        try {
          await call("publish", { group: group.id, thread, kind: thread ? "answer" : kind, title, text });
          edit("");
          name("");
          done();
        } catch (err) {
          warn(problemText(err));
        } finally {
          wait(false);
        }
      }}
    >
      {!thread && (
        <>
          <SelectField
            label="Post type"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as Kind);
              edit("");
              name("");
              warn("");
            }}
          >
            {Object.entries(kinds).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </SelectField>
          {kind === "note" && notes.length > 0 && (
            <SelectField
              label="Start from a library note"
              value=""
              onChange={(e) => {
                const note = notes.find((n) => n.id === e.target.value);
                if (note) {
                  name(note.title.slice(0, 100));
                  edit(note.text.slice(0, 6000));
                }
              }}
            >
              <option value="">Choose an excerpt (first 6,000 characters)</option>
              {notes.map((n) => (
                <option value={n.id} key={n.id}>
                  {n.title}
                </option>
              ))}
            </SelectField>
          )}
          <Field label="Title" maxLength={100} required value={title} onChange={(e) => name(e.target.value)} />
        </>
      )}
      <label className="grid gap-2 text-sm font-medium">
        {thread ? "Your reply" : kind === "resource" ? "HTTPS link" : kind === "question" ? "What have you tried?" : "Note to share"}
        <textarea
          rows={thread || kind === "resource" ? 2 : 6}
          className="w-full rounded-2xl bg-wash p-3 text-base"
          required
          maxLength={6000}
          value={text}
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      {!thread && (
        <p className="text-sm text-ink-2">
          Review before posting. Everyone in {group.name} can read and save this to their library. Leave out personal details.
        </p>
      )}
      {problem && <Problem text={problem} />}
      <Button type="submit" disabled={busy || !text.trim() || (!thread && !title.trim())}>
        {busy ? "Posting…" : thread ? "Reply" : "Share with group"}
      </Button>
    </form>
  );
}
