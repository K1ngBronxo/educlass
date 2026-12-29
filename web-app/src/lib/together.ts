"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TutorProblem, problemText } from "./tutor";

export interface Person {
 handle?:string;unread?:boolean;
  uid: string;
  name: string;
  avatar: string;
}
export interface ClassRow {
  id: string;
  group: string;
  groupName?: string;
  subjectId: string;
  title: string;
  at: number;
  live: boolean;
  teacher: string;
  link: string;
}
export interface Home {
 handle?:string;
  subjects: string[];
  code: string;
  friends: (Person & { shared: string[] })[];
  asks: Person[];
  waiting: Person[];
  groups: { subjectId: string; teacher: string; mine: boolean; school: string; id: string; name: string; parent: string | null; members: number; lastAt: number }[];
  classes: ClassRow[];
}
export interface Group {
  subjectId: string;
  teacher: string;
  /** The checked school its teacher belongs to, or nothing */
  school: string;
  id: string;
  name: string;
  code: string;
  admin: boolean;
  parent: { id: string; name: string } | null;
  subs: { id: string; name: string }[];
  members: (Person & { admin: boolean; parentRole: boolean })[];
  others: Person[];
  classes: ClassRow[];
  messages: { id: string; uid: string; name: string; text: string; at: number; reported: boolean }[];
}
export interface LiveQuiz {
  title: string;
  host: boolean;
  in: boolean;
  over: boolean;
  turn: number;
  total: number;
  left: number;
  answered: number;
  shown: boolean;
  ask: { prompt: string; options: string[]; answer?: number; explanation?: string } | null;
  chosen: number | null;
  gained: number;
  players: { name: string; me: boolean; score: number }[];
}

export async function call<T = null>(action: string, body: object = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch("/api/together", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...body }),
    });
  } catch {
    throw new TutorProblem("You seem to be offline. Try again when you are connected.");
  }
  const reply = (await res.json().catch(() => null)) as { data?: T; error?: string } | null;
  if (!res.ok || !reply) throw new TutorProblem(reply?.error ?? "Something went wrong. Try again.");
  return reply.data as T;
}

/** Asks again every `every` ms while the page is on screen. Keeps what it has if one request fails. */
export function useLive<T>(action: string, body: object, every: number, on = true) {
  const [snapshot, setSnapshot] = useState<{key:string;value:T} | null>(null);
  const [problem, setProblem] = useState("");
  const key = JSON.stringify(body);
  const turn = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const next = await call<T>(action, JSON.parse(key) as object);
      if (mine === turn.current) {
        setSnapshot({key:action+key,value:next});
        setProblem("");
      }
    } catch (err) {
      if (mine === turn.current) setProblem(problemText(err));
    }
  }, [action, key]);

  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    let live = true;
    const loop = async () => {
      if (document.visibilityState === "visible") await refresh();
      if (live) timer = setTimeout(loop, every);
    };
    void loop();
    const wake = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", wake);
    return () => {
      live = false;
      turn.current++;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [refresh, every, on]);

  const loaded = snapshot?.key === action + key;
  return { data: loaded ? snapshot.value : null, loaded, problem, refresh };
}

const INVITE = "educlass:invite";
/** An invite link has to survive onboarding and signing in. */
export const keepInvite = (code: string) => localStorage.setItem(INVITE, code);
export function takeInvite(): string {
  const code = localStorage.getItem(INVITE) ?? "";
  localStorage.removeItem(INVITE);
  return code;
}
export const hasInvite = () => localStorage.getItem(INVITE) !== null;
export const inviteLink = (code: string, path = "/app/together") => `${location.origin}${path}?code=${code}`;

export function when(at: number, now = Date.now()): string {
  const d = new Date(at);
  const time = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
  const days = Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Tomorrow, ${time}`;
  return `${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}, ${time}`;
}
