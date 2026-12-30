"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { buildPath, dayKey, splitToday, streak } from "./path";
import { useProfile } from "./session";
import { subjectById } from "./subjects";
import { PhotoFile } from "./tutor";
import { tutorRuntime } from "./tutor-runtime";
import type { Activity, ChatMessage, Stage } from "./types";
import { newId, useAll, useOne, vault } from "./vault";

/** Re-renders on a slow beat so "today" and due reviews stay true if the app is left open. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return now;
}

export function useStudyPath() {
  const profile = useProfile();
  const topics = useAll("topic");
  const activity = useAll("activity");
  const now = useNow();
  return useMemo(() => {
    const byDay: Record<string, Activity> = Object.fromEntries(activity.map((a) => [a.id, a]));
    const minutesToday = Math.floor((byDay[dayKey(now)]?.seconds ?? 0) / 60);
    const path = buildPath(profile, topics, (id) => subjectById(id).name, now);
    return { ...splitToday(path, profile.minutesPerDay, minutesToday), path, minutesToday, streak: streak(byDay, now), byDay, now };
  }, [profile, topics, activity, now]);
}

const BEAT = 15;
/** Counts time only while the page is visible and the student has touched it in the last two minutes. */
export function useStudyClock() {
  useEffect(() => {
    let last = Date.now();
    const touch = () => void (last = Date.now());
    const events = ["pointerdown", "keydown", "scroll"] as const;
    for (const e of events) window.addEventListener(e, touch, { passive: true, capture: true });
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible" || Date.now() - last > 120_000) return;
      const day = dayKey();
      vault.put("activity", day, { seconds: (vault.get("activity", day)?.seconds ?? 0) + BEAT });
    }, BEAT * 1000);
    return () => {
      clearInterval(timer);
      for (const e of events) window.removeEventListener(e, touch, { capture: true });
    };
  }, []);
}

/** A conversation with the tutor, streamed in the background and saved progressively so navigating away never drops replies. */
export function useTutor(kind: "lesson" | "chat", id: string, opts: { topicId?: string; stage?: Stage } = {}) {
  const chat = useOne(kind, id);
  const slot = useSyncExternalStore(
    tutorRuntime.subscribe,
    () => tutorRuntime.get(kind, id),
    () => tutorRuntime.get(kind, id),
  );
  const rawMessages = useMemo(() => chat?.messages ?? [], [chat]);
  // Hide the progressively persisted message from the static list while its live typing bubble is active to avoid duplicates.
  const messages = useMemo(
    () => (slot.busy && slot.messageId ? rawMessages.filter((m) => m.id !== slot.messageId) : rawMessages),
    [rawMessages, slot.busy, slot.messageId],
  );
  const attachment = useRef<{ messageId: string; photo: PhotoFile } | null>(null);
  const { topicId, stage } = opts;

  const append = useCallback(
    (message: Omit<ChatMessage, "id">) => {
      const now = vault.get(kind, id) ?? { title: "", messages: [], createdAt: Date.now() };
      const messageId = newId();
      vault.put(kind, id, {
        ...now,
        title: now.title || (message.role === "student" ? message.text.slice(0, 80) : ""),
        messages: [...now.messages, { ...message, id: messageId }],
      });
      return messageId;
    },
    [kind, id],
  );

  const run = useCallback(async () => {
    const saved = attachment.current;
    const question = vault.get(kind, id)?.messages.findLast((m) => m.role === "student");
    const queuedPhotos = saved && saved.messageId === question?.id ? [saved.photo] : [];
    await tutorRuntime.start({ kind, id, topicId, stage, photos: queuedPhotos, format: "text" });
    if (saved === attachment.current && !tutorRuntime.get(kind, id).problem) attachment.current = null;
  }, [kind, id, topicId, stage]);

  const stop = useCallback(() => {
    tutorRuntime.stop(kind, id);
  }, [kind, id]);

  const send = useCallback(
    (text: string, photo?: { photo: PhotoFile; preview: string }) => {
      if (tutorRuntime.get(kind, id).busy) return;
      const messageId = append({ role: "student", text: text || "Help me with this problem.", photo: photo?.preview, stage });
      attachment.current = photo ? { messageId, photo: photo.photo } : null;
      void run();
    },
    [append, id, kind, run, stage],
  );

  return {
    messages,
    live: slot.live,
    busy: slot.busy,
    problem: slot.problem,
    send,
    run,
    stop,
  };
}
