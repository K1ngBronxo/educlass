"use client";

import { History, SquarePen } from "@/components/icons";
import { useMemo, useState } from "react";
import { Composer, Messages } from "@/components/chat";
import { TrialCard } from "@/components/trial-card";
import { Button, IconButton, Sheet } from "@/components/ui";
import { useStudyClock, useTutor } from "@/lib/hooks";
import { useProfile, useSession } from "@/lib/session";
import { newId, useAll } from "@/lib/vault";

export default function TutorPage() {
  const chats = useAll("chat");
  const topics = useAll("topic");
  const profile = useProfile();
  const { bridge, trialExempt, trialStatus } = useSession();
  const sorted = useMemo(() => [...chats].sort((a, b) => b.createdAt - a.createdAt), [chats]);
  const [id, setId] = useState(() => newId());
  const [showPast, setShowPast] = useState(false);
  const { messages, live, busy, problem, send, run } = useTutor("chat", id);
  useStudyClock();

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
        <div className="flex">
          {sorted.length > 0 && (
            <IconButton label="Past conversations" onClick={() => setShowPast(true)}>
              <History className="size-5" />
            </IconButton>
          )}
          {!empty && !locked && (
            <IconButton label="New conversation" onClick={() => setId(newId())}>
              <SquarePen className="size-5" />
            </IconButton>
          )}
        </div>
      </div>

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
            Type a question or take a photo of the problem. We will work through it together.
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
          <Messages messages={messages} live={live} busy={busy} problem={problem} onRetry={() => void run()} onAsk={send} />
        </div>
      )}

      {!locked && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] bg-bg px-4 pb-3 md:bottom-0 md:px-8 md:pb-6">
          <div className="mx-auto max-w-3xl">
            <Composer key={id} onSend={send} busy={busy} placeholder="Ask anything" />
          </div>
        </div>
      )}

      <Sheet open={showPast} onClose={() => setShowPast(false)} title="Past conversations">
        <ul className="-mx-3">
          {sorted.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="press w-full rounded-2xl px-3 py-3 text-left hover:bg-wash"
                onClick={() => {
                  setId(c.id);
                  setShowPast(false);
                }}
              >
                <span className="block truncate font-medium">{c.title || "Conversation"}</span>
                <span className="text-[15px] text-ink-2">
                  {new Date(c.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}
