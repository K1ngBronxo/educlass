"use client";

import { History, SquarePen, Trash2 } from "@/components/icons";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Composer, Messages } from "@/components/chat";
import { TrialCard } from "@/components/trial-card";
import { Grok } from "@/components/grok";
import { Button, IconButton, Problem, Sheet } from "@/components/ui";
import { useStudyClock, useTutor } from "@/lib/hooks";
import { useProfile, useSession } from "@/lib/session";
import { SUBJECTS, searchTerms, subjectTerms } from "@/lib/subjects";
import { addTopic, makeCards, problemText, visibleText } from "@/lib/tutor";
import { tutorRuntime } from "@/lib/tutor-runtime";
import { newId, useAll, vault } from "@/lib/vault";

const SUBJECT_STOP = new Set([
  "and",
  "in",
  "of",
  "the",
  "for",
  "core",
  "general",
  "elective",
  "studies",
  "language",
  "technology",
  "design",
  "science",
  "engineering",
  "management",
  "art",
  "arts",
  "foundation",
  "studio",
  "education",
  "applied",
  "communication",
  "information",
  "additional",
  "intervention",
  "construction",
]);

function detectSubject(title: string, text: string, profileSubjects: string[]): string {
  const titleTerms = searchTerms(title);
  const bodyTerms = searchTerms(text.slice(0, 2500));
  const titleSet = new Set(titleTerms);
  const bodySet = new Set(bodyTerms);
  const titlePhrase = ` ${titleTerms.join(" ")} `;
  const bodyPhrase = ` ${bodyTerms.join(" ")} `;
  const mine = new Set(profileSubjects);

  let bestId = "";
  let bestScore = 0;

  for (const s of SUBJECTS) {
    let score = 0;
    const namePhrase = searchTerms(s.name).join(" ");
    if (namePhrase) {
      if (titlePhrase.includes(` ${namePhrase} `)) score += 10;
      else if (bodyPhrase.includes(` ${namePhrase} `)) score += 6;
    }
    const distinctive = [...new Set(subjectTerms(s.id))].filter((w) => w.length >= 3 && !SUBJECT_STOP.has(w));
    for (const term of distinctive) {
      if (titleSet.has(term)) score += 3;
      else if (bodySet.has(term)) score += 1;
    }
    if (score > 0 && mine.has(s.id)) score += 0.5;
    if (score > bestScore) {
      bestScore = score;
      bestId = s.id;
    }
  }

  return bestScore >= 1.5 ? bestId : profileSubjects[0] || "core_maths";
}

const activeChatKey = () => `educlass:active-chat:${vault.uid ?? "guest"}`;

function readActiveChatId(existingIds: string[]): string {
  if (typeof window !== "undefined") {
    try {
      const saved = sessionStorage.getItem(activeChatKey());
      if (saved && (existingIds.includes(saved) || tutorRuntime.get("chat", saved).busy)) return saved;
    } catch {}
  }
  return existingIds[0] ?? newId();
}

export default function TutorPage() {
  const router = useRouter();
  const chats = useAll("chat");
  const topics = useAll("topic");
  const profile = useProfile();
  const { session, bridge, trialExempt, trialStatus } = useSession();
  const sorted = useMemo(() => [...chats].sort((a, b) => b.createdAt - a.createdAt), [chats]);
  const [id, setId] = useState<string>(() => readActiveChatId(sorted.map((c) => c.id)));
  const [showPast, setShowPast] = useState(false);
  const [historyQuery, filterHistory] = useState("");
  const [scrollY, scrollHistory] = useState(0);
  const historyResults = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!showPast || !q) return sorted;
    return sorted.filter(c => c.title.toLowerCase().includes(q) ||
      c.messages.some(m => m.role === "student" && m.text.toLowerCase().includes(q)));
  }, [showPast, sorted, historyQuery]);
  const start = Math.max(0, Math.min(historyResults.length-14, Math.floor(scrollY/80)-3));
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [actionBusy, setActionBusy] = useState<string>("");
  const [actionNotice, setActionNotice] = useState<string>("");
  const [actionError, setActionError] = useState<string>("");
  const { messages, live, busy, problem, send, run, stop } = useTutor("chat", id);
  useStudyClock();

  useEffect(() => {
    try {
      sessionStorage.setItem(activeChatKey(), id);
    } catch {}
  }, [id]);

  // If the current chat has no messages yet and wasn't explicitly started fresh, don't force-switch,
  // but if the stored id got deleted elsewhere, recover smoothly.
  function selectChat(nextId: string) {
    setId(nextId);
    try {
      sessionStorage.setItem(activeChatKey(), nextId);
    } catch {}
  }

  function startNewChat() {
    const fresh = newId();
    selectChat(fresh);
    setShowPast(false);
  }

  function deleteOneChat(targetId: string) {
    tutorRuntime.forget("chat", targetId);
    vault.remove("chat", targetId);
    if (targetId === id) {
      const remaining = sorted.filter((c) => c.id !== targetId);
      selectChat(remaining[0]?.id ?? newId());
    }
  }

  function deleteAllChats() {
    for (const c of sorted) {
      tutorRuntime.forget("chat", c.id);
      vault.remove("chat", c.id);
    }
    setConfirmClearAll(false);
    setShowPast(false);
    selectChat(newId());
  }

  function inferSubject(clean: string, chatTitle: string) {
    const chatBody = [clean, ...messages.slice(-6).map((m) => visibleText(m.text))].join("\n");
    return detectSubject(chatTitle, chatBody, profile.subjects);
  }

  async function saveReplyAsNote(msgId: string, rawText: string) {
    const clean = visibleText(rawText).trim();
    if (!clean) return;
    const rawTitle = chats.find((c) => c.id === id)?.title || "";
    const subjectId = inferSubject(clean, rawTitle);
    const title = (rawTitle || "Tutor explanation").slice(0, 80);
    vault.put("material", newId(), {
      title: `Tutor · ${title}`,
      subjectId,
      from: "note",
      text: clean,
      topicsReady: false,
      createdAt: Date.now(),
    });
    setActionNotice(`Saved note to Library (${msgId.slice(0, 4)}).`);
    setTimeout(() => setActionNotice(""), 3000);
  }

  async function turnReplyIntoCards(msgId: string, rawText: string) {
    const clean = visibleText(rawText).trim();
    if (!clean || actionBusy) return;
    setActionBusy(`cards:${msgId}`);
    setActionError("");
    try {
      const rawTitle = chats.find((c) => c.id === id)?.title || "";
      const subjectId = inferSubject(clean, rawTitle);
      const title = (rawTitle || "Tutor study cards").slice(0, 50);
      const matId = newId();
      vault.put("material", matId, {
        title: `Tutor · ${title}`,
        subjectId,
        from: "note",
        text: clean,
        topicsReady: true,
        createdAt: Date.now(),
      });
      const topicId = addTopic({
        title,
        summary: clean.slice(0, 180),
        subjectId,
        materialId: matId,
      });
      await makeCards(topicId);
      setActionNotice("Flashcards created! Opening Practice cards…");
      router.push("/app/practice/cards");
    } catch (err) {
      setActionError(problemText(err));
    } finally {
      setActionBusy("");
    }
  }

  function quizFromReply(rawText: string) {
    const clean = visibleText(rawText).trim().slice(0, 2400);
    const rawTitle = chats.find((c) => c.id === id)?.title || "";
    const subjectId = inferSubject(clean, rawTitle);
    const title = (rawTitle || "Tutor topic").slice(0, 80);
    try {
      sessionStorage.setItem(
        "educlass:custom-quiz-seed",
        JSON.stringify({ subjectId, topic: title, notes: clean }),
      );
    } catch {}
    router.push("/app/studio/custom-quiz");
  }

  // Openers come from the student's own record, so there are none until there is something to say.
  const openers = useMemo(() => {
    const weak = topics.filter((t) => t.mastery !== null && t.mastery < 0.6).map((t) => `I still do not get ${t.title}`);
    const recent = topics.filter((t) => t.asked && t.mastery === null).map((t) => `Explain ${t.title} simply`);
    return [...weak, ...recent].slice(0, 3);
  }, [topics]);

  const locked = bridge && !trialExempt && trialStatus !== "active";
  const empty = messages.length === 0 && !busy;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-[34px] md:text-[44px]">Tutor</h1>
        <div className="flex items-center gap-1">
          {session?.provider === "google" && (profile.age == null || profile.age >= 18) && <Grok key={session.uid} />}
          {sorted.length > 0 && (
            <IconButton label="Past conversations" onClick={() => { setConfirmClearAll(false); scrollHistory(0); setShowPast(true); }}>
              <History className="size-5" />
            </IconButton>
          )}
          {!empty && !locked && (
            <IconButton label="New conversation" onClick={startNewChat}>
              <SquarePen className="size-5" />
            </IconButton>
          )}
        </div>
      </div>

      {actionNotice && (
        <p role="status" className="mb-4 rounded-2xl bg-wash px-4 py-2.5 text-[14px] font-medium">
          {actionNotice}
        </p>
      )}
      {actionError && <Problem text={actionError} className="mb-4" />}

      {locked ? (
        <div className="pt-2">
          <TrialCard />
        </div>
      ) : empty ? (
        <div className="pt-6 pb-10 md:pt-14">
          <p className="max-w-[24ch] font-display text-[28px] leading-tight font-semibold md:text-[36px]">
            What are you stuck on, {profile.name}?
          </p>
          <p className="mt-3 max-w-[46ch] text-[17px] text-ink-2">
            Type a question or take a photo of the problem. Replies stream live and stay saved even if you switch tabs.
          </p>
          {openers.length > 0 && (
            <div className="mt-7 grid justify-items-start gap-2">
              {openers.map((o) => (
                <Button key={o} look="soft" className="max-w-full text-left" onClick={() => send(o)}>
                  <span className="truncate">{o}</span>
                </Button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="pb-24">
          <Messages
            messages={messages}
            live={live}
            busy={busy}
            problem={problem}
            onRetry={() => void run()}
            onAsk={send}
            onStop={stop}
            renderTutorActions={(m) => (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void saveReplyAsNote(m.id, m.text)}
                  className="press rounded-full border border-line px-3 py-1 text-[13px] font-medium text-ink-2 hover:bg-wash hover:text-ink"
                >
                  Save as note
                </button>
                <button
                  type="button"
                  disabled={actionBusy === `cards:${m.id}`}
                  onClick={() => void turnReplyIntoCards(m.id, m.text)}
                  className="press rounded-full border border-line px-3 py-1 text-[13px] font-medium text-ink-2 hover:bg-wash hover:text-ink disabled:opacity-50"
                >
                  {actionBusy === `cards:${m.id}` ? "Making cards…" : "Make flashcards"}
                </button>
                <button
                  type="button"
                  onClick={() => quizFromReply(m.text)}
                  className="press rounded-full border border-line px-3 py-1 text-[13px] font-medium text-ink-2 hover:bg-wash hover:text-ink"
                >
                  Quiz me on this
                </button>
              </div>
            )}
          />
        </div>
      )}

      {!locked && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] bg-bg px-4 pb-3 md:bottom-0 md:px-8 md:pb-6">
          <div className="mx-auto max-w-3xl">
            <Composer key={id} onSend={send} busy={busy} placeholder="Ask anything" />
          </div>
        </div>
      )}

      <Sheet open={showPast} onClose={() => { setShowPast(false); setConfirmClearAll(false); filterHistory(""); scrollHistory(0); }} title="Past conversations">
        {sorted.length > 0 && (
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-3">
            <span className="text-[14px] text-ink-2">
              {sorted.length} saved {sorted.length === 1 ? "conversation" : "conversations"}
            </span>
            {confirmClearAll ? (
              <div className="flex items-center gap-2">
                <Button className="min-h-9 px-3.5 text-[14px]" onClick={deleteAllChats}>
                  Confirm delete all
                </Button>
                <Button look="soft" className="min-h-9 px-3.5 text-[14px]" onClick={() => setConfirmClearAll(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button look="soft" className="min-h-9 px-3.5 text-[14px]" onClick={() => setConfirmClearAll(true)}>
                Delete all
              </Button>
            )}
          </div>
        )}
        <input type="search" aria-label="Search past questions" placeholder="Search past questions" value={historyQuery}
          className="mb-3 w-full rounded-2xl border border-line bg-bg p-3"
          onChange={e=>{filterHistory(e.target.value);scrollHistory(0);}} />
        {!historyResults.length && <p role="status">No saved conversations match.</p>}
        <div key={historyQuery} className="max-h-[48dvh] overflow-y-auto" onScroll={e=>scrollHistory(e.currentTarget.scrollTop)}>
        <ul style={{paddingTop:start*80,paddingBottom:Math.max(0,historyResults.length-start-14)*80}}>
          {historyResults.slice(start,start+14).map((c) => {
            const replies = c.messages.filter((m) => m.role === "tutor").length;
            const active = c.id === id;
            return (
              <li key={c.id} className="flex h-20 items-center gap-1 rounded-2xl pr-2 hover:bg-wash">
                <button
                  type="button"
                  className="press min-w-0 flex-1 rounded-2xl px-3 py-3 text-left"
                  onClick={() => {
                    selectChat(c.id);
                    setShowPast(false);
                  }}
                >
                  <span className="block truncate font-medium">
                    {c.title || "Conversation"}
                    {active ? " · Current" : ""}
                  </span>
                  <span className="block truncate text-[14px] text-ink-2">
                    {new Date(c.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })} · {c.messages.length}{" "}
                    {c.messages.length === 1 ? "message" : "messages"}
                    {replies > 0 ? ` (${replies} AI)` : ""}
                  </span>
                </button>
                <IconButton
                  label={`Delete conversation ${c.title || "Conversation"}`}
                  onClick={() => deleteOneChat(c.id)}
                  className="shrink-0 text-ink-2 hover:text-no"
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </li>
            );
          })}
        </ul>
        </div>
      </Sheet>
    </div>
  );
}
