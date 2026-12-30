"use client";

import { ArrowUp, Camera, X } from "@/components/icons";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { preparePhoto } from "@/lib/files";
import { PhotoFile, problemText, visibleText } from "@/lib/tutor";
import type { ChatMessage } from "@/lib/types";
import { GradualStudyText, StudyText } from "./study-text";
import { VisualReply } from "./visual-reply";
import { IconButton, Problem, Thinking } from "./ui";

export function Messages({
  messages,
  live,
  busy,
  problem,
  onRetry,
  onAsk,
  onStop,
  renderTutorActions,
}: {
  messages: ChatMessage[];
  live: string;
  busy: boolean;
  problem: string;
  onRetry: () => void;
  /** Set in the open tutor chat, where replies can be drawn and can offer a next question. */
  onAsk?: (text: string) => void;
  onStop?: () => void;
  renderTutorActions?: (message: ChatMessage) => React.ReactNode;
}) {
  const end = useRef<HTMLDivElement>(null);
  const follow = useRef(true);

  useEffect(() => {
    const onScroll = () => {
      const page = document.documentElement;
      follow.current = page.scrollHeight - window.innerHeight - window.scrollY < 160;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // A student's own message always scrolls into view; a streaming reply only if they are at the bottom.
  const lastIsStudent = messages.at(-1)?.role === "student";
  useLayoutEffect(() => {
    if (lastIsStudent) follow.current = true;
    if (follow.current) end.current?.scrollIntoView({ block: "end" });
  }, [messages.length, lastIsStudent, live, problem]);

  const text = onAsk ? live : visibleText(live);
  return (
    <div className="flex flex-col gap-6">
      {messages.map((m) => (
        <Bubble key={m.id} message={m} onAsk={onAsk} actions={m.role === "tutor" ? renderTutorActions?.(m) : null} />
      ))}
      {busy && (
        <div className="flex flex-col gap-2">
          {!text ? (
            <Thinking label="Thinking" />
          ) : onAsk ? (
            <VisualReply text={text} streaming />
          ) : (
            <GradualStudyText text={text} streaming className="max-w-[62ch] text-[17px]" />
          )}
          {onStop && (
            <div>
              <button
                type="button"
                onClick={onStop}
                className="press rounded-full border border-line px-3 py-1 text-[13px] font-medium text-ink-2 hover:bg-wash hover:text-ink"
              >
                Stop typing
              </button>
            </div>
          )}
        </div>
      )}
      {problem && <Problem text={problem} onRetry={onRetry} />}
      <div ref={end} className="scroll-mb-44" />
    </div>
  );
}

function Bubble({
  message,
  onAsk,
  actions,
}: {
  message: ChatMessage;
  onAsk?: (text: string) => void;
  actions?: React.ReactNode;
}) {
  if (message.role === "tutor") {
    return (
      <div className="flex flex-col gap-2">
        {onAsk ? (
          <VisualReply text={message.text} onAsk={onAsk} />
        ) : (
          <StudyText text={visibleText(message.text)} className="max-w-[62ch] text-[17px]" />
        )}
        {actions}
      </div>
    );
  }
  return (
    <div className="max-w-[85%] self-end rounded-3xl rounded-br-lg bg-wash px-4 py-2.5 text-[17px]">
      {message.photo && <img src={message.photo} alt="Your photo" className="my-1.5 max-h-48 rounded-xl" />}
      <p className="whitespace-pre-wrap wrap-anywhere">{message.text}</p>
    </div>
  );
}

export function Composer({
  onSend,
  busy,
  placeholder,
  autoFocus,
}: {
  onSend: (text: string, photo?: { photo: PhotoFile; preview: string }) => void;
  busy: boolean;
  placeholder: string;
  autoFocus?: boolean;
}) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<{ photo: PhotoFile; preview: string } | null>(null);
  const [problem, setProblem] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  const ready = !busy && (text.trim().length > 0 || photo !== null);
  function submit() {
    if (!ready) return;
    onSend(text.trim(), photo ?? undefined);
    setText("");
    setPhoto(null);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="rounded-[28px] border border-edge bg-bg p-1.5 focus-within:border-ink"
    >
      {problem && <Problem text={problem} className="mb-1.5" />}
      {photo && (
        <div className="relative m-1.5 inline-block">
          <img src={photo.preview} alt="Photo to send" className="h-24 rounded-xl" />
          <button
            type="button"
            aria-label="Remove photo"
            onClick={() => setPhoto(null)}
            className="absolute -top-2 -right-2 grid size-8 place-items-center rounded-full bg-ink text-bg"
          >
            <X className="size-4" />
          </button>
        </div>
      )}
      <div className="flex items-end gap-1">
        <IconButton label="Add a photo of a problem" onClick={() => file.current?.click()} disabled={busy}>
          <Camera className="size-5" />
        </IconButton>
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const picked = e.target.files?.[0];
            e.target.value = "";
            if (!picked) return;
            setProblem("");
            try {
              setPhoto(await preparePhoto(picked));
              area.current?.focus();
            } catch (err) {
              setProblem(problemText(err));
            }
          }}
        />
        <textarea
          ref={area}
          rows={1}
          value={text}
          maxLength={4000}
          autoFocus={autoFocus}
          aria-label="Message to your tutor"
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // On a phone, Enter should make a new line.
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || matchMedia("(pointer: coarse)").matches) return;
            e.preventDefault();
            submit();
          }}
          className="min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[17px] leading-6 placeholder:text-ink-3 focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!ready}
          className="press grid size-11 shrink-0 place-items-center rounded-full bg-ink text-bg disabled:bg-press disabled:text-ink-3"
        >
          <ArrowUp className="size-5" />
        </button>
      </div>
    </form>
  );
}
