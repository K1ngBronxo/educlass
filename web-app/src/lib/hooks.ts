"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildPath, dayKey, splitToday, streak } from "./path";
import { useProfile } from "./session";
import { subjectById } from "./subjects";
import { PhotoFile, problemText, streamTutor } from "./tutor";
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

/** A conversation with the tutor, saved as it happens. */
export function useTutor(kind: "lesson" | "chat", id: string, opts: { topicId?: string; stage?: Stage } = {}) {
  const chat = useOne(kind, id);
  const messages = useMemo(() => chat?.messages ?? [], [chat]);
  const [live, setLive] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const control = useRef<AbortController | null>(null);
  const photos = useRef<PhotoFile[]>([]);
  const { topicId, stage } = opts;

  useEffect(
    () => () => {
      control.current?.abort();
      control.current = null;
      setBusy(false);
      setLive("");
    },
    [id, stage],
  );

  const append = useCallback(
    (message: Omit<ChatMessage, "id">) => {
      const now = vault.get(kind, id) ?? { title: "", messages: [], createdAt: Date.now() };
      vault.put(kind, id, {
        ...now,
        title: now.title || (message.role === "student" ? message.text.slice(0, 80) : ""),
        messages: [...now.messages, { ...message, id: newId() }],
      });
    },
    [kind, id],
  );

  const run = useCallback(async () => {
    if (control.current) return;
    const mine = new AbortController();
    control.current = mine;
    setBusy(true);
    setProblem("");
    setLive("");
    try {
      const text = await streamTutor(
        { messages: vault.get(kind, id)?.messages ?? [], topicId, stage, photos: photos.current, signal: mine.signal },
        setLive,
      );
      if (mine.signal.aborted) return;
      append({ role: "tutor", text, stage });
      photos.current = [];
    } catch (err) {
      if (!mine.signal.aborted) setProblem(problemText(err));
    } finally {
      if (control.current === mine) {
        control.current = null;
        setBusy(false);
        setLive("");
      }
    }
  }, [append, kind, id, topicId, stage]);

  const send = useCallback(
    (text: string, photo?: { photo: PhotoFile; preview: string }) => {
      if (control.current) return;
      photos.current = photo ? [photo.photo] : [];
      append({ role: "student", text: text || "Help me with this problem.", photo: photo?.preview, stage });
      void run();
    },
    [append, run, stage],
  );

  return { messages, live, busy, problem, send, run };
}
