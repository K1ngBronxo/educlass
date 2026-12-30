"use client";
import { useEffect, useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { useProfile, useSession, saveProfile } from "@/lib/session";
import { call, useLive, type Person } from "@/lib/together";
import { problemText, streamTutor, visibleText, getQuestions } from "@/lib/tutor";
import { useAll, vault, newId } from "@/lib/vault";
import { subjectById, offeredSubjects } from "@/lib/subjects";
import { Button, Field, SelectField, Sheet, TextArea, Problem } from "./ui";
import { TutorProblem } from "@/lib/problem";
import dynamic from "next/dynamic";
const ShareBook = dynamic(() => import("./studio/share-book"));
import { GradualStudyText, StudyText } from "./study-text";

export function Username({ name, compact = false }: { name?: string; compact?: boolean }) {
  const p = useProfile(),
    { accounts, session, owner, refresh: refreshSession } = useSession();
  const enabled = !!accounts && !!session && session.provider !== "guest";
  const { data, refresh, problem } = useLive<{ handle: string; duplicate?: boolean }>("myTag", {}, 120000, enabled);
  const [tag, set] = useState(""),
    [issue, warn] = useState(""),
    [busy, wait] = useState(false);
  if (enabled && !compact && problem) return <Problem text={problem} />;
  if (!enabled || !data || (compact && data.handle && !data.duplicate)) return null;
  const needsChange = !data.handle || Boolean(data.duplicate);
  async function claim() {
    wait(true);
    warn("");
    try {
      const displayName = p.role === "parent" ? "Parent" : name || p.name;
      await call("hello", { name: displayName, role: p.role, age: p.age ?? undefined });
      await call("claimTag", { handle: tag, name: displayName });
      await refresh();
      await refreshSession();
      set("");
    } catch (e) {
      warn(problemText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="my-4 grid gap-3 rounded-3xl border border-line p-4">
      {!needsChange ? (
        <div className="flex items-center justify-between gap-2">
          <strong>@{data.handle}</strong>
          <span className="rounded-full bg-wash px-2.5 py-0.5 text-[12px] font-medium text-ink-2">Unique username</span>
        </div>
      ) : (
        <>
          {data.duplicate && (
            <p className="text-sm font-medium text-no">
              @{data.handle} is already claimed by an earlier account. Choose a new unique username.
            </p>
          )}
          <Field
            label={data.duplicate ? "Choose a new unique username" : "Choose a permanent unique username"}
            value={tag}
            maxLength={21}
            onChange={(e) => set(e.target.value)}
            autoCapitalize="none"
            placeholder="@your.name"
          />
          <p className="text-sm text-ink-2">
            One person, one unique username across EduClass. Use a nickname without personal details.
          </p>
          <Button type="button" disabled={busy || !tag.trim() || !(name ?? p.name).trim()} onClick={claim}>
            {data.duplicate ? "Update username" : "Claim username"}
          </Button>
        </>
      )}
      {!compact && p.role === "student" && p.age === null && (
        <Field
          label="Age for study chat"
          min={8}
          max={100}
          type="number"
          defaultValue=""
          onBlur={(e) => {
            const val = Number(e.target.value);
            if (e.target.validity.valid && Number.isInteger(val) && val >= 8) {
              saveProfile({ age: val });
              void call("hello", { name: p.name, role: p.role, age: val }).catch(() => {});
            }
          }}
        />
      )}
      {issue && <Problem text={issue} />}
      {!compact && owner && <Moderation />}
    </div>
  );
}
export function InviteQR({ code }: { code: string }) {
  return (
    <details className="mt-3">
      <summary className="cursor-pointer font-semibold">Show my friend QR code</summary>
      <QRCodeSVG className="mt-2" value={location.origin + "/app/together?code=" + code} marginSize={4} size={168} />
    </details>
  );
}
type Message = { id: string; mine: boolean; text: string; mime: string; at: number; subject: string; reported: boolean };
function Media({ m }: { m: Pick<Message, "id" | "mime"> }) {
  const src = "/api/study-media?id=" + m.id;
  return !m.mime ? null : m.mime.startsWith("image") ? (
    <img src={src} alt="Shared study image" loading="lazy" className="mt-2 max-h-64 rounded-xl" />
  ) : m.mime.startsWith("audio") ? (
    <audio className="max-w-full" controls preload="none" src={src} />
  ) : (
    <video className="max-h-64" controls playsInline preload="none" src={src} />
  );
}
function Moderation() {
  const { data, refresh } = useLive<Message[]>("flags", {}, 60000);
  const [error, set] = useState("");
  return (
    <details>
      <summary>Reported messages ({data?.length ?? 0})</summary>
      {data?.map((m) => (
        <div key={m.id} className="my-4 break-words">
          <p>{m.text}</p>
          <Media m={m} />
          {[false, true].map((suspend) => (
            <Button
              key={String(suspend)}
              look="soft"
              onClick={() => {
                if (confirm("Remove this message" + (suspend ? " and suspend study chat for the sender" : "") + "?"))
                  void call("resolveFlag", { message: m.id, suspend })
                    .then(refresh)
                    .catch((e) => set(problemText(e)));
              }}
            >
              {suspend ? "Remove & suspend" : "Remove"}
            </Button>
          ))}
        </div>
      ))}
      {error}
    </details>
  );
}
export function Direct({ friend }: { friend: Person }) {
  const [open, show] = useState(false);
  if (process.env.NEXT_PUBLIC_DISABLE_STUDY_CHAT === "true") return null;
  return (
    <>
      <Button look="soft" onClick={() => show(true)}>
        {friend.unread ? "New chat" : "Chat"}
      </Button>
      <Sheet open={open} title={friend.handle ? "@" + friend.handle : friend.name} onClose={() => show(false)}>
        {open && <Conversation friend={friend} />}
      </Sheet>
    </>
  );
}
function Conversation({ friend }: { friend: Person }) {
  const profile = useProfile(),
    router = useRouter(),
    notes = useAll("material"),
    topics = useAll("topic");
  const other = friend.uid;
  const [before, setBefore] = useState(0),
    [subject, setSubject] = useState(profile.subjects[0] || "core_maths"),
    [text, set] = useState(""),
    [issue, warn] = useState(""),
    [busy, wait] = useState(false),
    [answer, say] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const { data, problem, refresh } = useLive<{ rows: Message[]; more: boolean; cursor: number }>(
    "thread",
    { other, before },
    15000,
  );
  const list = useRef<HTMLDivElement>(null);
  const latest = data?.rows.at(-1);
  useEffect(() => {
    if (!latest || problem || !list.current) return;
    list.current.scrollTop = list.current.scrollHeight;
    if (!before && !latest.mine && friend.unread) void call("markRead", { other, latest: latest.id }).catch(() => {});
  }, [before, latest?.id, problem, other, friend.unread]);
  async function work(fn: () => Promise<void>) {
    wait(true);
    warn("");
    say("");
    try {
      await fn();
    } catch (e) {
      warn(problemText(e));
    } finally {
      wait(false);
    }
  }
  async function send() {
    let f = file.current?.files?.[0];
    if (f?.type.startsWith("image/")) {
      const bitmap = await createImageBitmap(f);
      const canvas = document.createElement("canvas"),
        ratio = Math.min(1, 1500 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
      if (!blob) throw new TutorProblem("Choose another photo.");
      f = new File([blob], "study.jpg", { type: "image/jpeg" });
    }
    if (f) {
      if (f.size > 4000000) throw new TutorProblem("Choose a file under 4 MB.");
      const form = new FormData();
      form.set("file", f);
      form.set("subject", subject);
      form.set("text", text);
      form.set("other", other);
      const res = await fetch("/api/study-media", { method: "POST", body: form });
      if (!res.ok) throw new TutorProblem((await res.json()).error);
    } else await call("sendDirect", { subject, text, other });
    set("");
    if (file.current) file.current.value = "";
    setBefore(0);
    await refresh();
  }
  async function challenge(id: string) {
    const topic = topics.find((t) => t.id === id)!;
    const questions = await getQuestions(id, 5);
    const { code } = await call<{ code: string }>("makeQuiz", { name: profile.name, title: topic.title, questions });
    await call("sendDirect", { other, subject: topic.subjectId, text: "Quiz challenge " + code });
    router.push("/app/quiz/" + code);
  }
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <p className="text-sm text-ink-2">
        Study questions only. Text lasts 30 days. Attachments and captions last 7 days. Never share personal details.
      </p>
      {(issue || problem) && <Problem text={issue || problem} />}
      {data && !problem && (
        <>
          <div className="flex gap-4 text-sm font-semibold">
            {data.more && <button onClick={() => setBefore(data.cursor)}>Older messages</button>}
            <button
              onClick={() => {
                setBefore(0);
                void refresh();
              }}
            >
              Latest messages
            </button>
          </div>
          {!data.rows.length && <p>Start with a question about today's lesson.</p>}
          <div ref={list} className="grid max-h-[40dvh] grid-cols-1 gap-3 overflow-y-auto" aria-label="Study messages">
            {data.rows.map((m) => (
              <article
                className={"rounded-2xl border border-line p-3 [overflow-wrap:anywhere] " + (m.mine ? "ml-6 bg-wash" : "mr-6")}
                key={m.id}
              >
                <div className="mb-1 text-xs text-ink-2">
                  {m.mine ? "You" : friend.name} · {subjectById(m.subject).name} · {new Date(m.at).toLocaleString()}
                </div>
                <StudyText text={m.text} />
                <Media m={m} />
                {!m.reported && (
                  <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold">
                    <button
                      disabled={busy}
                      onClick={() => {
                        vault.put("material", newId(), {
                          subjectId: m.subject,
                          title: m.text.slice(0, 65),
                          text: m.text,
                          createdAt: Date.now(),
                          topicsReady: false,
                          from: "note",
                        });
                        say("Saved text to your library.");
                      }}
                    >
                      Save text
                    </button>
                    <button
                      disabled={busy}
                      onClick={() =>
                        work(async () => {
                          say(
                            visibleText(
                              await streamTutor(
                                {
                                  messages: [
                                    { id: newId(), role: "student", text: "Explain this study question step by step: " + m.text },
                                  ],
                                  signal: new AbortController().signal,
                                },
                                say,
                              ),
                            ),
                          );
                        })
                      }
                    >
                      Explain
                    </button>
                    {m.text.startsWith("Curriculum PDF · ") && <ShareBook message={m.text} subject={m.subject} />}
                    {/^Quiz challenge \d{6}$/.test(m.text) && (
                      <button
                        onClick={() =>
                          work(async () => {
                            const code = m.text.slice(-6);
                            await call("joinQuiz", { code, name: profile.name });
                            router.push("/app/quiz/" + code);
                          })
                        }
                      >
                        Join quiz
                      </button>
                    )}
                    {/^Study room G-[A-Z0-9]{8}$/.test(m.text) && (
                      <button
                        onClick={() =>
                          work(async () => {
                            const id = await call<string>("joinGroup", { code: m.text.slice(-10) });
                            router.push("/app/together/" + id + "?room=1");
                          })
                        }
                      >
                        Open room
                      </button>
                    )}
                    {!m.mine && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          work(async () => {
                            await call("flagDirect", { message: m.id });
                            await refresh();
                            say("Sent for review.");
                          })
                        }
                      >
                        Report
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
          {answer && <GradualStudyText text={answer} streaming={busy} />}
          <SelectField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
            {offeredSubjects(profile).map((s) => (
              <option value={s.id} key={s.id}>
                {s.name}
              </option>
            ))}
          </SelectField>
          <details>
            <summary className="cursor-pointer font-semibold">Study together</summary>
            <div className="mt-3 grid gap-3">
              <ShareBook subject={subject} pick={set} />
              <SelectField
                label="Add a note excerpt"
                value=""
                onChange={(e) => set(notes.find((n) => n.id === e.target.value)?.text.slice(0, 1000) ?? "")}
              >
                <option value="">Review before sending</option>
                {notes
                  .filter((n) => n.subjectId === subject)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.title}
                    </option>
                  ))}
              </SelectField>
              <SelectField
                label="Send a live quiz challenge"
                disabled={busy}
                value=""
                onChange={(e) => {
                  const id = e.target.value;
                  if (id) void work(() => challenge(id));
                }}
              >
                <option value="">Choose a studied topic</option>
                {topics
                  .filter((t) => t.subjectId === subject)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
              </SelectField>
              <Button
                look="soft"
                disabled={busy}
                onClick={() =>
                  work(async () => {
                    const id = await call<string>("makeGroup", {
                      people: [],
                      subjectId: subject,
                      title: subjectById(subject).name + " revision",
                    });
                    const g = await call<{ code: string }>("group", { group: id });
                    await call("sendDirect", { other, subject, text: "Study room " + g.code });
                    router.push("/app/together/" + id + "?room=1");
                  })
                }
              >
                Create a study room
              </Button>
            </div>
          </details>
          <TextArea label="Question or caption" maxLength={1000} value={text} onChange={(e) => set(e.target.value)} rows={3} />
          <label className="text-sm">
            Photo, 30s video or 60s audio · 4 MB each · 10 files or 10 MB a day
            <input
              className="mt-2 block w-full"
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/webm,audio/mp4"
              ref={file}
            />
          </label>
          <Button disabled={!text.trim() || busy} onClick={() => work(send)}>
            {busy ? "Working…" : "Send"}
          </Button>
        </>
      )}
    </div>
  );
}
