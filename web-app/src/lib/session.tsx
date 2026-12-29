"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SUBJECTS } from "./subjects";
import type { Profile } from "./types";
import { newId, useOne, vault } from "./vault";

export interface Session {
  uid: string;
  email: string;
  name: string;
  picture?: string;
  provider: "google" | "email" | "guest";
}

interface SessionState {
  ready: boolean;
  /** The server could not be reached and nobody is signed in on this device */
  offline: boolean;
  session: Session | null;
  google: boolean;
  accounts: boolean;
  bridge: boolean;
  ai: boolean;
  refresh: () => Promise<Session | null>;
  /** `erase` also deletes this student's work from the device, once the server has let go. */
  signOut: (erase?: boolean) => Promise<void>;
}

const Ctx = createContext<SessionState | null>(null);
const LAST = "educlass:session";
const ADOPT = "educlass:adopt";

export const BLANK_PROFILE: Profile = {
  name: "",
  role: "student",
  heardFrom: "",
  age: null,
  need: "",
  stress: null,
  worry: "",
  goal: "",
  studyTime: "",
  style: "clear",
  school: "",
  form: "",
  programme: "",
  subjects: [],
  feelings: {},
  examDate: "",
  minutesPerDay: 30,
  struggles: "",
  notes: [],
  onboarded: false,
};

/** Before leaving to sign in, remember that this guest's work should follow them. */
export function carryWorkToAccount() {
  if (vault.uid) localStorage.setItem(ADOPT, vault.uid);
}

/** Brings over notes and profile details saved by the first version of the app. */
function importFirstVersion(uid: string) {
  if (vault.all("profile").length) return;
  try {
    const old = JSON.parse(localStorage.getItem("educlass_saas_db_v1") ?? "null") as {
      accounts?: { uid: string; displayName?: string; school?: string; formLevel?: string; programme?: string }[];
      sources?: { ownerUid: string; title: string; subjectId: string; extractedText: string; kind: string; createdAt: number }[];
    } | null;
    const account = old?.accounts?.find((a) => a.uid === uid);
    if (!account) return;
    vault.put("profile", "me", {
      ...BLANK_PROFILE,
      name: account.displayName ?? "",
      school: account.school ?? "",
      form: account.formLevel ?? "",
      programme: account.programme ?? "",
    });
    for (const s of old?.sources ?? []) {
      // Version one stored an apology as the "text" of scanned PDFs.
      if (s.ownerUid !== uid || !s.extractedText || s.extractedText.startsWith("Uploaded PDF ")) continue;
      vault.put("material", newId(), {
        title: s.title,
        subjectId: SUBJECTS.some((x) => x.id === s.subjectId) ? s.subjectId : "other",
        text: s.extractedText,
        from: s.kind === "pdf_upload" ? "pdf" : "note",
        topicsReady: false,
        createdAt: s.createdAt,
      });
    }
  } catch {}
}

function openFor(session: Session) {
  vault.open(session.uid);
  const adopt = localStorage.getItem(ADOPT);
  if (adopt && session.provider !== "guest") {
    vault.adopt(adopt);
    localStorage.removeItem(ADOPT);
  }
  importFirstVersion(session.uid);
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState({
    ready: false,
    offline: false,
    session: null as Session | null,
    google: false,
    accounts: false,
    ai: true,
    bridge: false,
  });

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) throw new Error("session");
      const data = (await res.json()) as { session: Session | null; google: boolean; accounts: boolean; bridge: boolean; ai: boolean };
      if (data.session) {
        localStorage.setItem(LAST, JSON.stringify(data.session));
        openFor(data.session);
        if (data.accounts && data.session.provider !== "guest") {
          // On a new device the profile arrives from the server, so wait for it before choosing a screen.
          const first = vault.startSync();
          if (!vault.all("profile").length) await Promise.race([first, new Promise((r) => setTimeout(r, 8000))]);
        }
      } else {
        localStorage.removeItem(LAST);
        vault.close();
      }
      setState({ ready: true, offline: false, ...data });
      return data.session;
    } catch {
      // No connection: carry on with whoever was last signed in here.
      let last: Session | null = null;
      try {
        last = JSON.parse(localStorage.getItem(LAST) ?? "null") as Session | null;
      } catch {}
      if (last) openFor(last);
      setState((s) => ({ ...s, ready: true, offline: !last, session: last }));
      return last;
    }
  }, []);

  useEffect(() => {
    void refresh();
    const save = () => vault.flush();
    const wake = () => (document.visibilityState === "hidden" ? vault.flush() : void vault.sync());
    window.addEventListener("pagehide", save);
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      window.removeEventListener("pagehide", save);
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [refresh]);

  const signOut = useCallback(async (erase = false) => {
    await vault.sync();
    const res = await fetch("/api/auth/session", { method: "DELETE" });
    if (!res.ok) throw new Error("sign-out");
    localStorage.removeItem(LAST);
    if (erase) vault.erase();
    else vault.close();
    setState((s) => ({ ...s, session: null }));
  }, []);

  const value = useMemo(() => ({ ...state, refresh, signOut }), [state, refresh, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession needs SessionProvider");
  return v;
}

export function useProfile(): Profile {
  const p = useOne("profile", "me");
  return useMemo(() => ({ ...BLANK_PROFILE, ...p }), [p]);
}

export function saveProfile(change: Partial<Profile>) {
  vault.put("profile", "me", { ...BLANK_PROFILE, ...vault.get("profile", "me"), ...change });
}
