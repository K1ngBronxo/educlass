"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { SUBJECTS } from "./subjects";
import { TutorProblem } from "./problem";
import type { Profile, Role } from "./types";
import { newId, useOne, vault } from "./vault";

export interface Session {
  uid: string;
  email: string;
  name: string;
  picture?: string;
  provider: "google" | "email" | "guest";
}

export type TrialState = "off" | "exempt" | "google_required" | "new" | "active" | "expired" | "ended";

interface SessionState {
  ready: boolean;
  /** The server could not be reached and nobody is signed in on this device */
  offline: boolean;
  session: Session | null;
  google: boolean;
  accounts: boolean;
  bridge: boolean;
  /** Excluded from the forced allow/trial flow (owner account) */
  trialExempt: boolean;
  trialStatus: TrialState;
  /** Unique @username tied to this account */
  username: string;
  /** True when signed-in user must claim or change a duplicate username before using the app */
  usernameRequired: boolean;
  /** True when another older account already owns this user's handle */
  usernameDuplicate: boolean;
  /** Authoritative role locked on the server */
  serverRole: Role | null;
  /** Runs EduClass, so can check schools */
  owner?: boolean;
  ai: boolean;
  refresh: () => Promise<Session | null>;
  /** `erase` also deletes this student's work from the device, once the server has let go. */
  signOut: (erase?: boolean) => Promise<void>;
  /** Deletes the account and everything in it, here and on the server. */
  deleteAccount: (password: string) => Promise<void>;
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
  avatar: "",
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
    trialExempt: false,
    trialStatus: "off" as TrialState,
    username: "",
    usernameRequired: false,
    usernameDuplicate: false,
    serverRole: null as Role | null,
    owner: false,
  });

  /** False after opening without a connection, when neither the account nor syncing has started yet. */
  const reached = useRef(false);
  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) throw new Error("session");
      reached.current = true;
      const data = (await res.json()) as {
        session: Session | null;
        google: boolean;
        accounts: boolean;
        bridge: boolean;
        trialExempt?: boolean;
        trialStatus?: TrialState;
        username?: string;
        usernameRequired?: boolean;
        usernameDuplicate?: boolean;
        serverRole?: Role | null;
        ai: boolean;
        owner: boolean;
      };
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
      setState({
        ready: true,
        offline: false,
        ...data,
        trialExempt: Boolean(data.trialExempt),
        trialStatus: data.trialStatus ?? "off",
        username: data.username ?? "",
        usernameRequired: Boolean(data.usernameRequired),
        usernameDuplicate: Boolean(data.usernameDuplicate),
        serverRole: data.serverRole ?? null,
      });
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
    const wake = () => {
      if (document.visibilityState === "hidden") vault.flush();
      else void (reached.current ? vault.sync() : refresh());
    };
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
    setState((s) => ({ ...s, session: null, username: "", usernameRequired: false, usernameDuplicate: false, serverRole: null }));
  }, []);

  const deleteAccount = useCallback(async (password: string) => {
    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password, sure: true }),
    });
    if (!res.ok) throw new TutorProblem(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "That did not work. Try again.");
    localStorage.removeItem(LAST);
    vault.erase();
    setState((s) => ({ ...s, session: null, username: "", usernameRequired: false, usernameDuplicate: false, serverRole: null }));
  }, []);

  const value = useMemo(() => ({ ...state, refresh, signOut, deleteAccount }), [state, refresh, signOut, deleteAccount]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession needs SessionProvider");
  return v;
}

export function useProfile(): Profile {
  const p = useOne("profile", "me");
  const ctx = useContext(Ctx);
  const lockedRole = ctx?.serverRole;
  return useMemo(() => {
    const merged = { ...BLANK_PROFILE, ...p };
    if (lockedRole) merged.role = lockedRole;
    return merged;
  }, [p, lockedRole]);
}

export function saveProfile(change: Partial<Profile>) {
  const next: Profile & { photo?: string } = { ...BLANK_PROFILE, ...vault.get("profile", "me"), ...change };
  delete next.photo; // people could once use their own picture, so clear any that was saved
  vault.put("profile", "me", next);
}
