"use client";

import type { ChatMessage, Stage } from "./types";
import { PhotoFile, problemText, streamTutor, visibleText } from "./tutor";
import { newId, vault } from "./vault";

export interface StreamSlot {
  busy: boolean;
  live: string;
  problem: string;
  /** ID of the assistant message currently being streamed & persisted in vault */
  messageId: string | null;
}

const IDLE: StreamSlot = { busy: false, live: "", problem: "", messageId: null };

interface ActiveRun {
  controller: AbortController;
  slot: StreamSlot;
  kind: "lesson" | "chat";
  id: string;
  stage?: Stage;
  lastSavedAt: number;
}

const slotKey = (kind: "lesson" | "chat", id: string) => `${kind}:${id}`;

/**
 * Module-level AI streaming runtime that lives OUTSIDE React components.
 * Navigating away from Tutor or switching tabs NEVER aborts an in-flight reply:
 * it keeps streaming in the background and saves progressively into `vault` (and Convex sync).
 */
class TutorRuntime {
  private runs = new Map<string, ActiveRun>();
  private slots = new Map<string, StreamSlot>();
  private listeners = new Set<() => void>();

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };

  private emit() {
    for (const fn of this.listeners) fn();
  }

  get(kind: "lesson" | "chat", id: string): StreamSlot {
    return this.slots.get(slotKey(kind, id)) ?? IDLE;
  }

  private setSlot(key: string, next: StreamSlot) {
    this.slots.set(key, next);
    this.emit();
  }

  private upsertTutorMessage(kind: "lesson" | "chat", id: string, messageId: string, text: string, stage?: Stage) {
    const clean = text;
    if (!clean.trim()) return;
    const now = vault.get(kind, id) ?? { title: "", messages: [], createdAt: Date.now() };
    const idx = now.messages.findIndex((m) => m.id === messageId);
    const msg: ChatMessage = { id: messageId, role: "tutor", text: clean, ...(stage ? { stage } : {}) };
    const messages = idx >= 0 ? now.messages.map((m, i) => (i === idx ? msg : m)) : [...now.messages, msg];
    vault.put(kind, id, {
      ...now,
      messages,
    });
  }

  async start(opts: {
    kind: "lesson" | "chat";
    id: string;
    topicId?: string;
    stage?: Stage;
    photos?: PhotoFile[];
    format?: "text" | "visual";
  }) {
    const key = slotKey(opts.kind, opts.id);
    if (this.runs.has(key)) return;

    const controller = new AbortController();
    const messages = vault.get(opts.kind, opts.id)?.messages ?? [];
    const previous = this.get(opts.kind, opts.id);
    const last = messages.at(-1);
    // Retry replaces a failed partial reply. A fresh student turn always gets a new reply.
    const messageId = previous.problem && last?.role === "tutor" && last.id === previous.messageId
      ? last.id : newId();
    const run: ActiveRun = {
      controller,
      slot: { busy: true, live: "", problem: "", messageId },
      kind: opts.kind,
      id: opts.id,
      stage: opts.stage,
      lastSavedAt: 0,
    };
    this.runs.set(key, run);
    this.setSlot(key, run.slot);

    const history = messages.filter((m) => m.id !== messageId);

    try {
      const fullText = await streamTutor(
        {
          messages: history,
          topicId: opts.topicId,
          stage: opts.stage,
          photos: opts.photos,
          format: opts.format ?? "text",
          signal: controller.signal,
        },
        (partial) => {
          if (controller.signal.aborted) return;
          run.slot = { ...run.slot, live: partial };
          this.setSlot(key, run.slot);
          const now = Date.now();
          // Progressively persist every 350ms so even a hard reload keeps the reply.
          if (now - run.lastSavedAt >= 350 && partial.trim()) {
            run.lastSavedAt = now;
            this.upsertTutorMessage(opts.kind, opts.id, messageId, partial, opts.stage);
          }
        },
      );
      if (this.runs.get(key) !== run) return;
      if (fullText.trim()) {
        this.upsertTutorMessage(opts.kind, opts.id, messageId, fullText, opts.stage);
      }
      this.runs.delete(key);
      this.setSlot(key, { busy: false, live: "", problem: "", messageId: null });
    } catch (err) {
      if (this.runs.get(key) !== run) return;
      const partial = run.slot.live.trim();
      if (partial) {
        this.upsertTutorMessage(opts.kind, opts.id, messageId, partial, opts.stage);
      }
      this.runs.delete(key);
      if (controller.signal.aborted) {
        this.setSlot(key, { busy: false, live: "", problem: "", messageId: null });
      } else {
        this.setSlot(key, { busy: false, live: "", problem: problemText(err), messageId });
      }
    }
  }

  /** Stops streaming cleanly while preserving whatever text already arrived. */
  stop(kind: "lesson" | "chat", id: string) {
    const key = slotKey(kind, id);
    const run = this.runs.get(key);
    if (!run) return;
    if (run.slot.live.trim() && run.slot.messageId) {
      this.upsertTutorMessage(run.kind, run.id, run.slot.messageId, run.slot.live, run.stage);
    }
    run.controller.abort();
    this.runs.delete(key);
    this.setSlot(key, IDLE);
  }

  /** Cancels and clears state when a conversation is deleted. */
  forget(kind: "lesson" | "chat", id: string) {
    const key = slotKey(kind, id);
    const run = this.runs.get(key);
    if (run) {
      run.controller.abort();
      this.runs.delete(key);
    }
    this.slots.delete(key);
    this.emit();
  }
}

export const tutorRuntime = new TutorRuntime();

/** Background-safe runtime for Studio AI tools so switching tabs never loses generated plans, notes, or feedback. */
export interface StudioSlot {
  busy: boolean;
  answer: string;
  issue: string;
  fresh: boolean;
}

const STUDIO_IDLE: StudioSlot = { busy: false, answer: "", issue: "", fresh: false };
const STUDIO_STORAGE_PREFIX = "educlass:studio-ai:";

class StudioRuntime {
  private controllers = new Map<string, AbortController>();
  private slots = new Map<string, StudioSlot>();
  private listeners = new Set<() => void>();

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };

  private emit() {
    for (const fn of this.listeners) fn();
  }

  private storageKey(key: string) {
    return `${STUDIO_STORAGE_PREFIX}${vault.uid ?? "anon"}:${key}`;
  }

  get(key: string): StudioSlot {
    const existing = this.slots.get(key);
    if (existing) return existing;
    if (typeof window !== "undefined") {
      try {
        const saved = sessionStorage.getItem(this.storageKey(key));
        if (saved) {
          const slot: StudioSlot = { busy: false, answer: saved, issue: "", fresh: false };
          this.slots.set(key, slot);
          return slot;
        }
      } catch {}
    }
    return STUDIO_IDLE;
  }

  setAnswer(key: string, answer: string) {
    this.controllers.get(key)?.abort();
    this.controllers.delete(key);
    const slot: StudioSlot = { busy: false, answer, issue: "", fresh: false };
    this.slots.set(key, slot);
    if (typeof window !== "undefined") {
      try {
        if (answer) sessionStorage.setItem(this.storageKey(key), answer);
        else sessionStorage.removeItem(this.storageKey(key));
      } catch {}
    }
    this.emit();
  }

  async ask(key: string, text: string): Promise<string | undefined> {
    this.controllers.get(key)?.abort();
    const c = new AbortController();
    this.controllers.set(key, c);
    this.slots.set(key, { busy: true, answer: "", issue: "", fresh: true });
    this.emit();

    try {
      const response = visibleText(
        await streamTutor(
          { messages: [{ id: newId(), role: "student", text }], format: "text", signal: c.signal },
          (partial) => {
            if (c.signal.aborted) return;
            const clean = visibleText(partial);
            this.slots.set(key, { busy: true, answer: clean, issue: "", fresh: true });
            this.emit();
          },
        ),
      );
      if (c.signal.aborted) return undefined;
      this.controllers.delete(key);
      this.slots.set(key, { busy: false, answer: response, issue: "", fresh: true });
      if (typeof window !== "undefined") {
        try {
          if (response) sessionStorage.setItem(this.storageKey(key), response);
        } catch {}
      }
      this.emit();
      return response;
    } catch (err) {
      if (c.signal.aborted) return undefined;
      this.controllers.delete(key);
      const prev = this.slots.get(key)?.answer ?? "";
      this.slots.set(key, { busy: false, answer: prev, issue: problemText(err), fresh: false });
      this.emit();
      return undefined;
    }
  }
}

export const studioRuntime = new StudioRuntime();
