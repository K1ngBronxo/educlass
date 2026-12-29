"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { CURATED_PDFS, CURATED_QUIZ_BANKS, QuizQuestion, subjectById } from "@/data/curriculum";

export interface StudentAccount {
  uid: string;
  email: string;
  passwordHash: string;
  provider?: "google" | "email";
  picture?: string;
  displayName: string;
  school: string;
  formLevel: string;
  programme: string;
  focusSubjects: string[];
  avatarColor: string;
  bio: string;
  onboarded: boolean;
  lastSeenAt: number;
  createdAt: number;
}

export interface StudentSource {
  id: string;
  ownerUid: string;
  subjectId: string;
  title: string;
  kind: "pdf_upload" | "text_note";
  fileName?: string;
  fileSizeBytes?: number;
  extractedText: string;
  isActive: boolean;
  createdAt: number;
}

export type StudioMode =
  | "chat"
  | "socratic"
  | "study_guide"
  | "flashcards"
  | "practice_quiz"
  | "guided_lesson"
  | "podcast"
  | "true_false"
  | "knowledge_gaps"
  | "oral_mock"
  | "written_mock"
  | "whiteboard_steps"
  | "quiz_json"
  | "daily_plan_json";

export interface AiDailyTask {
  id: string;
  ownerUid: string;
  title: string;
  subjectId: string;
  estimatedMinutes: string;
  focusCue: string;
  done: boolean;
  createdAt: number;
}

export interface AiStudioMessage {
  id: string;
  ownerUid: string;
  role: "user" | "assistant";
  mode: StudioMode;
  text: string;
  imagePreview?: string;
  citations: string[];
  modelLabel?: string;
  createdAt: number;
}

export interface ExamPlan {
  id: string;
  ownerUid: string;
  title: string;
  subjectId: string;
  examDate: string;
  targetGrade: string;
  completedSteps: number[];
  materialNotes: string;
  createdAt: number;
}

export interface WhiteboardStep {
  title: string;
  formula: string;
  explanation: string;
  highlight: string;
}

export interface WhiteboardSession {
  id: string;
  ownerUid: string;
  prompt: string;
  steps: WhiteboardStep[];
  createdAt: number;
}

export interface GroupChannel {
  id: string;
  name: string;
  description: string;
  isGeneral: boolean;
  adminOnlyPost: boolean;
}

export interface GroupChatMessage {
  id: string;
  groupId: string;
  channelId: string;
  senderUid: string;
  senderName: string;
  senderSchool: string;
  isAdmin: boolean;
  text: string;
  createdAt: number;
}

export interface StudyGroup {
  id: string;
  name: string;
  subjectId: string;
  motto: string;
  adminUid: string;
  adminName: string;
  memberUids: string[];
  channels: GroupChannel[];
  createdAt: number;
}

export interface AssignedClass {
  id: string;
  groupId: string;
  groupName: string;
  subjectId: string;
  title: string;
  hostUid: string;
  hostName: string;
  scheduledAt: number;
  youtubeVideoId: string;
  prepNote: string;
  createdAt: number;
}

export interface FriendshipRecord {
  id: string;
  requesterUid: string;
  addresseeUid: string;
  status: "pending" | "accepted";
  createdAt: number;
}

export interface CustomQuizRoom {
  id: string;
  title: string;
  subjectId: string;
  topicArea: string;
  hostUid: string;
  hostName: string;
  secondsPerQuestion: number;
  questions: QuizQuestion[];
  createdAt: number;
}

export interface QuizSubmission {
  id: string;
  roomKey: string;
  uid: string;
  studentName: string;
  school: string;
  score: number;
  total: number;
  percentage: number;
  submittedAt: number;
}

interface UserPrefs {
  activeCuratedPdfIds: string[];
  completedDailyTopicIds: string[];
  savedPdfIds: string[];
  bookmarkedNewsIds: string[];
  creditsTotal: number;
  creditsUsed: number;
  streakDays: number;
  weeklyMinutes: number[];
  lastStudyDayKey: string;
}

interface PersistedDatabase {
  accounts: StudentAccount[];
  prefsByUid: Record<string, UserPrefs>;
  sources: StudentSource[];
  aiMessages: AiStudioMessage[];
  aiDailyTasks: AiDailyTask[];
  examPlans: ExamPlan[];
  whiteboardSessions: WhiteboardSession[];
  groups: StudyGroup[];
  groupMessages: GroupChatMessage[];
  assignedClasses: AssignedClass[];
  friendships: FriendshipRecord[];
  customQuizRooms: CustomQuizRoom[];
  quizSubmissions: QuizSubmission[];
}

const DB_KEY = "educlass_saas_db_v1";
const SESSION_KEY = "educlass_saas_session_uid_v1";

const DEFAULT_PREFS: UserPrefs = {
  activeCuratedPdfIds: ["pdf_emaths", "pdf_core_maths"],
  completedDailyTopicIds: [],
  savedPdfIds: [],
  bookmarkedNewsIds: [],
  creditsTotal: 100,
  creditsUsed: 0,
  streakDays: 0,
  weeklyMinutes: [0, 0, 0, 0, 0, 0, 0],
  lastStudyDayKey: "",
};

const EMPTY_DB: PersistedDatabase = {
  accounts: [],
  prefsByUid: {},
  sources: [],
  aiMessages: [],
  aiDailyTasks: [],
  examPlans: [],
  whiteboardSessions: [],
  groups: [],
  groupMessages: [],
  assignedClasses: [],
  friendships: [],
  customQuizRooms: [],
  quizSubmissions: [],
};

function makeUid(prefix = "usr"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36).slice(-4)}`;
}

function hashSimple(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h_${(h >>> 0).toString(16)}`;
}

function loadDb(): PersistedDatabase {
  if (typeof window === "undefined") return EMPTY_DB;
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (!raw) return EMPTY_DB;
    return { ...EMPTY_DB, ...(JSON.parse(raw) as Partial<PersistedDatabase>) };
  } catch {
    return EMPTY_DB;
  }
}

interface EduClassContextValue {
  ready: boolean;
  convexConnected: boolean;
  googleConfigured: boolean;
  googleCallbackUri: string;
  currentUser: StudentAccount | null;
  currentPrefs: UserPrefs;
  // Auth (Student login only, unique UID per account)
  signUpWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  // Profile & preferences
  completeOnboarding: (data: {
    displayName: string;
    school: string;
    formLevel: string;
    programme: string;
    focusSubjects: string[];
    avatarColor: string;
    bio?: string;
  }) => void;
  creditsRemaining: number;
  creditsTotal: number;
  creditsPlan: string;
  streakDays: number;
  weeklyMinutes: number[];
  logStudyMinutes: (minutes: number) => void;
  togglePrefItem: (
    field: "activeCuratedPdfIds" | "completedDailyTopicIds" | "savedPdfIds" | "bookmarkedNewsIds",
    id: string,
  ) => void;
  // AI-Managed Daily Study Tasks (no static demo tasks)
  myDailyTasks: AiDailyTask[];
  replaceDailyTasks: (
    tasks: Array<{ title: string; subjectId: string; estimatedMinutes: string; focusCue: string }>,
  ) => void;
  toggleDailyTask: (taskId: string) => void;
  // Sources & AI Studio
  mySources: StudentSource[];
  addTextNote: (subjectId: string, title: string, extractedText: string) => void;
  addUploadedPdf: (subjectId: string, title: string, fileName: string, fileSizeBytes: number, extractedText: string) => void;
  toggleSourceActive: (sourceId: string) => void;
  deleteSource: (sourceId: string) => void;
  myAiMessages: AiStudioMessage[];
  aiThinking: boolean;
  askEduClassAi: (
    prompt: string,
    mode?: StudioMode,
    image?: { base64: string; mimeType: string; previewUrl: string },
  ) => Promise<string | null>;
  clearAiChat: () => void;
  // Exam Prep Plans (10-Step Mastery Path)
  myExamPlans: ExamPlan[];
  createExamPlan: (input: {
    title: string;
    subjectId: string;
    examDate: string;
    targetGrade: string;
    materialNotes: string;
  }) => ExamPlan | null;
  toggleExamPlanStep: (planId: string, stepNumber: number) => void;
  deleteExamPlan: (planId: string) => void;
  // Interactive AI Whiteboard Sessions
  myWhiteboardSessions: WhiteboardSession[];
  saveWhiteboardSession: (prompt: string, steps: WhiteboardStep[]) => WhiteboardSession | null;
  // Groups & Assigned Classes
  groups: StudyGroup[];
  createGroup: (name: string, subjectId: string, motto: string, subChannels: string[]) => StudyGroup | null;
  joinGroup: (groupId: string) => void;
  addSubChannel: (groupId: string, name: string, description: string, adminOnlyPost: boolean) => void;
  getChannelMessages: (channelId: string) => GroupChatMessage[];
  sendGroupMessage: (groupId: string, channelId: string, text: string) => void;
  assignedClasses: AssignedClass[];
  scheduleAssignedClass: (input: {
    groupId: string;
    subjectId: string;
    title: string;
    scheduledAt: number;
    youtubeVideoId: string;
    prepNote: string;
  }) => void;
  // Real Friends across registered accounts
  registeredStudents: StudentAccount[];
  friendships: FriendshipRecord[];
  sendFriendRequest: (targetUid: string) => void;
  respondFriendRequest: (friendshipId: string, accept: boolean) => void;
  // Live Quizzes & Real-Time Leaderboard
  customQuizRooms: CustomQuizRoom[];
  createQuizRoom: (input: {
    title: string;
    subjectId: string;
    topicArea: string;
    secondsPerQuestion: number;
    questions: QuizQuestion[];
  }) => CustomQuizRoom | null;
  submitQuizScore: (roomKey: string, score: number, total: number) => void;
  getLeaderboard: (roomKey: string) => QuizSubmission[];
}

const EduClassContext = createContext<EduClassContextValue | null>(null);

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const convexClient = convexUrl ? new ConvexReactClient(convexUrl) : null;

export function EduClassProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [db, setDb] = useState<PersistedDatabase>(EMPTY_DB);
  const [sessionUid, setSessionUid] = useState<string | null>(null);
  const [googleConfigured, setGoogleConfigured] = useState(false);
  const [googleCallbackUri, setGoogleCallbackUri] = useState("");
  const [aiThinking, setAiThinking] = useState(false);

  const persist = useCallback((updater: (prev: PersistedDatabase) => PersistedDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(DB_KEY, JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  }, []);

  useEffect(() => {
    let active = true;
    const loaded = loadDb();
    setDb(loaded);

    const savedUid = window.localStorage.getItem(SESSION_KEY);
    if (savedUid && loaded.accounts.some((a) => a.uid === savedUid)) {
      setSessionUid(savedUid);
      // Instant paint for returning students while server session syncs in the background
      setReady(true);
    }

    fetch("/api/auth/session", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            googleConfigured?: boolean;
            googleCallbackUri?: string;
            session?: {
              uid: string;
              email: string;
              name?: string;
              picture?: string;
              provider: "google" | "email";
            } | null;
          } | null,
        ) => {
          if (!active || !data) return;
          setGoogleConfigured(Boolean(data.googleConfigured));
          setGoogleCallbackUri(data.googleCallbackUri ?? "");

          if (data.authenticated && data.session) {
            const s = data.session;
            const now = Date.now();
            persist((prev) => {
              const byUid = prev.accounts.find((a) => a.uid === s.uid);
              const byEmail = prev.accounts.find((a) => a.email === s.email.toLowerCase());
              const existing = byUid ?? byEmail;

              if (existing) {
                const updated: StudentAccount = {
                  ...existing,
                  uid: s.uid,
                  provider: s.provider,
                  picture: s.picture || existing.picture,
                  displayName: existing.displayName || s.name || "",
                  lastSeenAt: now,
                };
                return {
                  ...prev,
                  accounts: prev.accounts.map((a) => (a.uid === existing.uid ? updated : a)),
                  prefsByUid: {
                    ...prev.prefsByUid,
                    [s.uid]: prev.prefsByUid[s.uid] ?? prev.prefsByUid[existing.uid] ?? { ...DEFAULT_PREFS },
                  },
                };
              }

              const created: StudentAccount = {
                uid: s.uid,
                email: s.email.toLowerCase(),
                passwordHash: s.provider === "google" ? "oauth_google_pkce" : "server_session",
                provider: s.provider,
                picture: s.picture,
                displayName: s.name || "",
                school: "",
                formLevel: "SHS 3",
                programme: "General Science",
                focusSubjects: ["emaths", "core_maths"],
                avatarColor: s.provider === "google" ? "#2D5947" : "#B44722",
                bio: "",
                onboarded: false,
                lastSeenAt: now,
                createdAt: now,
              };
              return {
                ...prev,
                accounts: [created, ...prev.accounts],
                prefsByUid: { ...prev.prefsByUid, [s.uid]: { ...DEFAULT_PREFS } },
              };
            });
            setSessionUid(s.uid);
            window.localStorage.setItem(SESSION_KEY, s.uid);
          }
        },
      )
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, [persist]);

  const currentUser = useMemo(
    () => db.accounts.find((a) => a.uid === sessionUid) ?? null,
    [db.accounts, sessionUid],
  );

  const currentPrefs = useMemo<UserPrefs>(() => {
    if (!sessionUid) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(db.prefsByUid[sessionUid] ?? {}) };
  }, [db.prefsByUid, sessionUid]);

  const signUpWithEmail = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: "Enter a valid student email address." };
      }
      if (password.length < 8) {
        return { ok: false, error: "Password must be at least 8 characters for account security." };
      }
      if (db.accounts.some((a) => a.email === cleanEmail)) {
        return { ok: false, error: "An account with this email already exists. Sign in instead." };
      }

      try {
        const res = await fetch("/api/auth/email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ mode: "signup", email: cleanEmail, password }),
        });
        const data = (await res.json()) as { ok?: boolean; uid?: string; error?: string };
        if (!res.ok || !data.uid) {
          return { ok: false, error: data.error ?? "Unable to create student account." };
        }

        const uid = data.uid;
        const now = Date.now();
        const account: StudentAccount = {
          uid,
          email: cleanEmail,
          passwordHash: hashSimple(password),
          provider: "email",
          displayName: "",
          school: "",
          formLevel: "SHS 3",
          programme: "General Science",
          focusSubjects: ["emaths", "core_maths"],
          avatarColor: "#B44722",
          bio: "",
          onboarded: false,
          lastSeenAt: now,
          createdAt: now,
        };

        persist((prev) => ({
          ...prev,
          accounts: [account, ...prev.accounts],
          prefsByUid: { ...prev.prefsByUid, [uid]: { ...DEFAULT_PREFS } },
        }));
        setSessionUid(uid);
        window.localStorage.setItem(SESSION_KEY, uid);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error reaching authentication service." };
      }
    },
    [db.accounts, persist],
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (password.length < 8) {
        return { ok: false, error: "Password must be at least 8 characters." };
      }
      const found = db.accounts.find((a) => a.email === cleanEmail);
      if (!found || found.passwordHash !== hashSimple(password)) {
        return { ok: false, error: "Incorrect email or password. Create a student account if you are new." };
      }

      try {
        const res = await fetch("/api/auth/email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ mode: "signin", email: cleanEmail, password }),
        });
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          return { ok: false, error: data.error ?? "Authentication failed." };
        }
      } catch {
        return { ok: false, error: "Network error reaching authentication service." };
      }

      persist((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.uid === found.uid ? { ...a, lastSeenAt: Date.now() } : a,
        ),
      }));
      setSessionUid(found.uid);
      window.localStorage.setItem(SESSION_KEY, found.uid);
      return { ok: true };
    },
    [db.accounts, persist],
  );

  const signOut = useCallback(async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE", credentials: "same-origin" });
    } catch {}
    setSessionUid(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const completeOnboarding = useCallback(
    (data: {
      displayName: string;
      school: string;
      formLevel: string;
      programme: string;
      focusSubjects: string[];
      avatarColor: string;
      bio?: string;
    }) => {
      if (!sessionUid) return;
      persist((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.uid === sessionUid
            ? {
                ...a,
                displayName: data.displayName.trim(),
                school: data.school.trim() || "SHS Ghana",
                formLevel: data.formLevel,
                programme: data.programme,
                focusSubjects: data.focusSubjects.length ? data.focusSubjects : ["core_maths"],
                avatarColor: data.avatarColor,
                bio: data.bio?.trim() ?? a.bio,
                onboarded: true,
                lastSeenAt: Date.now(),
              }
            : a,
        ),
      }));
    },
    [sessionUid, persist],
  );

  const togglePrefItem = useCallback(
    (
      field: "activeCuratedPdfIds" | "completedDailyTopicIds" | "savedPdfIds" | "bookmarkedNewsIds",
      id: string,
    ) => {
      if (!sessionUid) return;
      persist((prev) => {
        const cur = { ...DEFAULT_PREFS, ...(prev.prefsByUid[sessionUid] ?? {}) };
        const arr = cur[field];
        const next = arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
        return {
          ...prev,
          prefsByUid: {
            ...prev.prefsByUid,
            [sessionUid]: { ...cur, [field]: next },
          },
        };
      });
    },
    [sessionUid, persist],
  );

  const mySources = useMemo(
    () => (sessionUid ? db.sources.filter((s) => s.ownerUid === sessionUid) : []),
    [db.sources, sessionUid],
  );

  const addTextNote = useCallback(
    (subjectId: string, title: string, extractedText: string) => {
      if (!sessionUid) return;
      const src: StudentSource = {
        id: makeUid("src"),
        ownerUid: sessionUid,
        subjectId,
        title: title.trim(),
        kind: "text_note",
        extractedText: extractedText.trim().slice(0, 60000),
        isActive: true,
        createdAt: Date.now(),
      };
      persist((prev) => ({ ...prev, sources: [src, ...prev.sources] }));
    },
    [sessionUid, persist],
  );

  const addUploadedPdf = useCallback(
    (subjectId: string, title: string, fileName: string, fileSizeBytes: number, extractedText: string) => {
      if (!sessionUid) return;
      const src: StudentSource = {
        id: makeUid("src"),
        ownerUid: sessionUid,
        subjectId,
        title: title.trim() || fileName.replace(/\.pdf$/i, ""),
        kind: "pdf_upload",
        fileName,
        fileSizeBytes,
        extractedText: extractedText.trim().slice(0, 60000),
        isActive: true,
        createdAt: Date.now(),
      };
      persist((prev) => ({ ...prev, sources: [src, ...prev.sources] }));
    },
    [sessionUid, persist],
  );

  const toggleSourceActive = useCallback(
    (sourceId: string) => {
      if (!sessionUid) return;
      persist((prev) => ({
        ...prev,
        sources: prev.sources.map((s) =>
          s.id === sourceId && s.ownerUid === sessionUid ? { ...s, isActive: !s.isActive } : s,
        ),
      }));
    },
    [sessionUid, persist],
  );

  const deleteSource = useCallback(
    (sourceId: string) => {
      if (!sessionUid) return;
      persist((prev) => ({
        ...prev,
        sources: prev.sources.filter((s) => !(s.id === sourceId && s.ownerUid === sessionUid)),
      }));
    },
    [sessionUid, persist],
  );

  const myAiMessages = useMemo(
    () => (sessionUid ? db.aiMessages.filter((m) => m.ownerUid === sessionUid) : []),
    [db.aiMessages, sessionUid],
  );

  const logStudyMinutes = useCallback(
    (minutes: number) => {
      if (!sessionUid || minutes <= 0) return;
      const now = new Date();
      const dayIdx = (now.getDay() + 6) % 7; // Mon=0 .. Sun=6
      const dayKey = now.toISOString().slice(0, 10);
      persist((prev) => {
        const cur = { ...DEFAULT_PREFS, ...(prev.prefsByUid[sessionUid] ?? {}) };
        const nextWeek = [...(cur.weeklyMinutes?.length === 7 ? cur.weeklyMinutes : DEFAULT_PREFS.weeklyMinutes)];
        nextWeek[dayIdx] = (nextWeek[dayIdx] ?? 0) + minutes;
        const streakDays =
          cur.lastStudyDayKey && cur.lastStudyDayKey !== dayKey
            ? (cur.streakDays ?? 1) + 1
            : Math.max(1, cur.streakDays ?? 1);
        return {
          ...prev,
          prefsByUid: {
            ...prev.prefsByUid,
            [sessionUid]: {
              ...cur,
              weeklyMinutes: nextWeek,
              streakDays,
              lastStudyDayKey: dayKey,
            },
          },
        };
      });
    },
    [sessionUid, persist],
  );

  const askEduClassAi = useCallback(
    async (
      prompt: string,
      mode: StudioMode = "chat",
      image?: { base64: string; mimeType: string; previewUrl: string },
    ): Promise<string | null> => {
      if (!sessionUid || !currentUser) return null;
      const clean = prompt.trim() || (image ? "Solve and explain this problem step by step." : "");
      if (!clean && !image) return null;

      const userMsg: AiStudioMessage = {
        id: makeUid("msg"),
        ownerUid: sessionUid,
        role: "user",
        mode,
        text: clean,
        imagePreview: image?.previewUrl,
        citations: [],
        createdAt: Date.now(),
      };
      persist((prev) => ({ ...prev, aiMessages: [...prev.aiMessages, userMsg] }));
      setAiThinking(true);

      const curatedBlocks = CURATED_PDFS.filter((p) =>
        currentPrefs.activeCuratedPdfIds.includes(p.id),
      ).map((p) => ({
        title: p.title,
        subject: subjectById(p.subjectId).label,
        content: p.sections
          .map((s) => `${s.heading}\n${s.paragraphs.join("\n")}\nExample: ${s.workedExample}`)
          .join("\n\n"),
      }));

      const customBlocks = mySources
        .filter((s) => s.isActive)
        .map((s) => ({
          title: s.title,
          subject: subjectById(s.subjectId).label,
          content: s.extractedText,
        }));

      try {
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: clean,
            mode,
            sources: [...customBlocks, ...curatedBlocks],
            imageBase64: image?.base64,
            imageMimeType: image?.mimeType,
            student: {
              name: currentUser.displayName,
              school: currentUser.school,
              formLevel: currentUser.formLevel,
              programme: currentUser.programme,
            },
          }),
        });
        const data = (await res.json()) as {
          text?: string;
          citations?: string[];
          model?: string;
        };

        const replyText = data.text ?? "Could not generate a response right now.";
        const aiMsg: AiStudioMessage = {
          id: makeUid("msg"),
          ownerUid: sessionUid,
          role: "assistant",
          mode,
          text: replyText,
          citations: data.citations ?? [],
          modelLabel: data.model ?? "EduClass AI",
          createdAt: Date.now(),
        };
        persist((prev) => {
          const cur = { ...DEFAULT_PREFS, ...(prev.prefsByUid[sessionUid] ?? {}) };
          return {
            ...prev,
            aiMessages: [...prev.aiMessages, aiMsg],
            prefsByUid: {
              ...prev.prefsByUid,
              [sessionUid]: {
                ...cur,
                creditsUsed: Math.min(cur.creditsTotal, (cur.creditsUsed ?? 0) + 1),
              },
            },
          };
        });
        logStudyMinutes(3);
        return replyText;
      } catch {
        const errMsg: AiStudioMessage = {
          id: makeUid("msg"),
          ownerUid: sessionUid,
          role: "assistant",
          mode,
          text: "Network error reaching EduClass AI. Check your connection and try again.",
          citations: [],
          createdAt: Date.now(),
        };
        persist((prev) => ({ ...prev, aiMessages: [...prev.aiMessages, errMsg] }));
        return null;
      } finally {
        setAiThinking(false);
      }
    },
    [sessionUid, currentUser, currentPrefs, mySources, persist, logStudyMinutes],
  );

  const myExamPlans = useMemo(
    () => (sessionUid ? (db.examPlans ?? []).filter((p) => p.ownerUid === sessionUid) : []),
    [db.examPlans, sessionUid],
  );

  const createExamPlan = useCallback(
    (input: {
      title: string;
      subjectId: string;
      examDate: string;
      targetGrade: string;
      materialNotes: string;
    }) => {
      if (!sessionUid) return null;
      const plan: ExamPlan = {
        id: makeUid("plan"),
        ownerUid: sessionUid,
        title: input.title.trim() || "WASSCE Exam Prep",
        subjectId: input.subjectId,
        examDate: input.examDate,
        targetGrade: input.targetGrade || "A1",
        completedSteps: [],
        materialNotes: input.materialNotes.trim(),
        createdAt: Date.now(),
      };
      persist((prev) => ({
        ...prev,
        examPlans: [plan, ...(prev.examPlans ?? [])],
      }));
      logStudyMinutes(4);
      return plan;
    },
    [sessionUid, persist, logStudyMinutes],
  );

  const toggleExamPlanStep = useCallback(
    (planId: string, stepNumber: number) => {
      if (!sessionUid) return;
      persist((prev) => ({
        ...prev,
        examPlans: (prev.examPlans ?? []).map((p) => {
          if (p.id !== planId || p.ownerUid !== sessionUid) return p;
          const exists = p.completedSteps.includes(stepNumber);
          return {
            ...p,
            completedSteps: exists
              ? p.completedSteps.filter((n) => n !== stepNumber)
              : [...p.completedSteps, stepNumber].sort((a, b) => a - b),
          };
        }),
      }));
      logStudyMinutes(5);
    },
    [sessionUid, persist, logStudyMinutes],
  );

  const deleteExamPlan = useCallback(
    (planId: string) => {
      if (!sessionUid) return;
      persist((prev) => ({
        ...prev,
        examPlans: (prev.examPlans ?? []).filter((p) => !(p.id === planId && p.ownerUid === sessionUid)),
      }));
    },
    [sessionUid, persist],
  );

  const myWhiteboardSessions = useMemo(
    () =>
      sessionUid ? (db.whiteboardSessions ?? []).filter((w) => w.ownerUid === sessionUid) : [],
    [db.whiteboardSessions, sessionUid],
  );

  const saveWhiteboardSession = useCallback(
    (prompt: string, steps: WhiteboardStep[]) => {
      if (!sessionUid) return null;
      const item: WhiteboardSession = {
        id: makeUid("wb"),
        ownerUid: sessionUid,
        prompt: prompt.trim(),
        steps,
        createdAt: Date.now(),
      };
      persist((prev) => ({
        ...prev,
        whiteboardSessions: [item, ...(prev.whiteboardSessions ?? [])].slice(0, 20),
      }));
      logStudyMinutes(4);
      return item;
    },
    [sessionUid, persist, logStudyMinutes],
  );

  const clearAiChat = useCallback(() => {
    if (!sessionUid) return;
    persist((prev) => ({
      ...prev,
      aiMessages: prev.aiMessages.filter((m) => m.ownerUid !== sessionUid),
    }));
  }, [sessionUid, persist]);

  const createGroup = useCallback(
    (name: string, subjectId: string, motto: string, subChannels: string[]) => {
      if (!sessionUid || !currentUser) return null;
      const groupId = makeUid("grp");
      const generalId = makeUid("ch");
      const channels: GroupChannel[] = [
        {
          id: generalId,
          name: "general",
          description: "Open chat for everyone in the group",
          isGeneral: true,
          adminOnlyPost: false,
        },
      ];
      for (const raw of subChannels) {
        const slug = raw
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9\- ]/g, "")
          .replace(/\s+/g, "-");
        if (!slug || slug === "general") continue;
        const adminOnly = slug.includes("announce") || slug.includes("news");
        channels.push({
          id: makeUid("ch"),
          name: slug,
          description: adminOnly
            ? "Admin-only class dates and Edu News notices"
            : `Focused sub-group for #${slug}`,
          isGeneral: false,
          adminOnlyPost: adminOnly,
        });
      }

      const group: StudyGroup = {
        id: groupId,
        name: name.trim(),
        subjectId,
        motto: motto.trim() || "SHS WASSCE study group",
        adminUid: sessionUid,
        adminName: currentUser.displayName || "Student",
        memberUids: [sessionUid],
        channels,
        createdAt: Date.now(),
      };
      const welcomeMsg: GroupChatMessage = {
        id: makeUid("gmsg"),
        groupId,
        channelId: generalId,
        senderUid: sessionUid,
        senderName: currentUser.displayName || "Student",
        senderSchool: currentUser.school || "SHS Ghana",
        isAdmin: true,
        text: `Created ${group.name}. Welcome everyone. Share past questions, notes, and prep schedules here.`,
        createdAt: Date.now(),
      };

      persist((prev) => ({
        ...prev,
        groups: [group, ...prev.groups],
        groupMessages: [...prev.groupMessages, welcomeMsg],
      }));
      return group;
    },
    [sessionUid, currentUser, persist],
  );

  const joinGroup = useCallback(
    (groupId: string) => {
      if (!sessionUid) return;
      persist((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id === groupId && !g.memberUids.includes(sessionUid)
            ? { ...g, memberUids: [...g.memberUids, sessionUid] }
            : g,
        ),
      }));
    },
    [sessionUid, persist],
  );

  const addSubChannel = useCallback(
    (groupId: string, name: string, description: string, adminOnlyPost: boolean) => {
      if (!sessionUid) return;
      const slug = name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\- ]/g, "")
        .replace(/\s+/g, "-");
      if (!slug) return;
      persist((prev) => ({
        ...prev,
        groups: prev.groups.map((g) => {
          if (g.id !== groupId || g.adminUid !== sessionUid) return g;
          return {
            ...g,
            channels: [
              ...g.channels,
              {
                id: makeUid("ch"),
                name: slug,
                description: description.trim() || `Sub-group #${slug}`,
                isGeneral: false,
                adminOnlyPost,
              },
            ],
          };
        }),
      }));
    },
    [sessionUid, persist],
  );

  const getChannelMessages = useCallback(
    (channelId: string) => db.groupMessages.filter((m) => m.channelId === channelId),
    [db.groupMessages],
  );

  const sendGroupMessage = useCallback(
    (groupId: string, channelId: string, text: string) => {
      if (!sessionUid || !currentUser) return;
      const clean = text.trim();
      if (!clean) return;
      const group = db.groups.find((g) => g.id === groupId);
      const channel = group?.channels.find((c) => c.id === channelId);
      if (!group || !channel) return;
      if (channel.adminOnlyPost && group.adminUid !== sessionUid) return;

      const msg: GroupChatMessage = {
        id: makeUid("gmsg"),
        groupId,
        channelId,
        senderUid: sessionUid,
        senderName: currentUser.displayName || "Student",
        senderSchool: currentUser.school || "SHS Ghana",
        isAdmin: group.adminUid === sessionUid,
        text: clean,
        createdAt: Date.now(),
      };
      persist((prev) => ({
        ...prev,
        groupMessages: [...prev.groupMessages, msg],
      }));
    },
    [sessionUid, currentUser, db.groups, persist],
  );

  const scheduleAssignedClass = useCallback(
    (input: {
      groupId: string;
      subjectId: string;
      title: string;
      scheduledAt: number;
      youtubeVideoId: string;
      prepNote: string;
    }) => {
      if (!sessionUid || !currentUser) return;
      const group = db.groups.find((g) => g.id === input.groupId);
      if (!group) return;
      const item: AssignedClass = {
        id: makeUid("asg"),
        groupId: group.id,
        groupName: group.name,
        subjectId: input.subjectId,
        title: input.title.trim(),
        hostUid: sessionUid,
        hostName: currentUser.displayName || "Group Admin",
        scheduledAt: input.scheduledAt,
        youtubeVideoId: input.youtubeVideoId.trim() || "ueTCFj8L5fk",
        prepNote: input.prepNote.trim(),
        createdAt: Date.now(),
      };
      persist((prev) => ({
        ...prev,
        assignedClasses: [...prev.assignedClasses, item].sort((a, b) => a.scheduledAt - b.scheduledAt),
      }));
    },
    [sessionUid, currentUser, db.groups, persist],
  );

  const sendFriendRequest = useCallback(
    (targetUid: string) => {
      if (!sessionUid || targetUid === sessionUid) return;
      const exists = db.friendships.some(
        (f) =>
          (f.requesterUid === sessionUid && f.addresseeUid === targetUid) ||
          (f.requesterUid === targetUid && f.addresseeUid === sessionUid),
      );
      if (exists) return;
      const rec: FriendshipRecord = {
        id: makeUid("fr"),
        requesterUid: sessionUid,
        addresseeUid: targetUid,
        status: "pending",
        createdAt: Date.now(),
      };
      persist((prev) => ({ ...prev, friendships: [rec, ...prev.friendships] }));
    },
    [sessionUid, db.friendships, persist],
  );

  const respondFriendRequest = useCallback(
    (friendshipId: string, accept: boolean) => {
      if (!sessionUid) return;
      persist((prev) => ({
        ...prev,
        friendships: accept
          ? prev.friendships.map((f) =>
              f.id === friendshipId && f.addresseeUid === sessionUid
                ? { ...f, status: "accepted" }
                : f,
            )
          : prev.friendships.filter((f) => f.id !== friendshipId),
      }));
    },
    [sessionUid, persist],
  );

  const createQuizRoom = useCallback(
    (input: {
      title: string;
      subjectId: string;
      topicArea: string;
      secondsPerQuestion: number;
      questions: QuizQuestion[];
    }) => {
      if (!sessionUid || !currentUser) return null;
      const room: CustomQuizRoom = {
        id: makeUid("qroom"),
        title: input.title.trim(),
        subjectId: input.subjectId,
        topicArea: input.topicArea.trim(),
        hostUid: sessionUid,
        hostName: currentUser.displayName || "Student",
        secondsPerQuestion: input.secondsPerQuestion,
        questions: input.questions.length ? input.questions : CURATED_QUIZ_BANKS[0].questions,
        createdAt: Date.now(),
      };
      persist((prev) => ({
        ...prev,
        customQuizRooms: [room, ...prev.customQuizRooms],
      }));
      return room;
    },
    [sessionUid, currentUser, persist],
  );

  const submitQuizScore = useCallback(
    (roomKey: string, score: number, total: number) => {
      if (!sessionUid || !currentUser) return;
      const sub: QuizSubmission = {
        id: makeUid("qsub"),
        roomKey,
        uid: sessionUid,
        studentName: currentUser.displayName || "Student",
        school: currentUser.school || "SHS Ghana",
        score,
        total,
        percentage: total > 0 ? Math.round((score / total) * 100) : 0,
        submittedAt: Date.now(),
      };
      persist((prev) => ({
        ...prev,
        quizSubmissions: [...prev.quizSubmissions, sub],
      }));
    },
    [sessionUid, currentUser, persist],
  );

  const getLeaderboard = useCallback(
    (roomKey: string) => {
      const rows = db.quizSubmissions.filter((s) => s.roomKey === roomKey);
      const best = new Map<string, QuizSubmission>();
      for (const r of rows) {
        const prev = best.get(r.uid);
        if (!prev || r.percentage > prev.percentage) {
          best.set(r.uid, r);
        }
      }
      return Array.from(best.values()).sort(
        (a, b) => b.percentage - a.percentage || a.submittedAt - b.submittedAt,
      );
    },
    [db.quizSubmissions],
  );

  const myDailyTasks = useMemo(
    () => (sessionUid ? (db.aiDailyTasks ?? []).filter((t) => t.ownerUid === sessionUid) : []),
    [db.aiDailyTasks, sessionUid],
  );

  const replaceDailyTasks = useCallback(
    (
      tasks: Array<{ title: string; subjectId: string; estimatedMinutes: string; focusCue: string }>,
    ) => {
      if (!sessionUid) return;
      const now = Date.now();
      const created: AiDailyTask[] = tasks.map((t, i) => ({
        id: makeUid(`task${i}`),
        ownerUid: sessionUid,
        title: t.title.trim(),
        subjectId: t.subjectId || "emaths",
        estimatedMinutes: t.estimatedMinutes || "15 min",
        focusCue: t.focusCue || "",
        done: false,
        createdAt: now + i,
      }));
      persist((prev) => ({
        ...prev,
        aiDailyTasks: [
          ...created,
          ...(prev.aiDailyTasks ?? []).filter((x) => x.ownerUid !== sessionUid),
        ],
      }));
      logStudyMinutes(2);
    },
    [sessionUid, persist, logStudyMinutes],
  );

  const toggleDailyTask = useCallback(
    (taskId: string) => {
      if (!sessionUid) return;
      persist((prev) => ({
        ...prev,
        aiDailyTasks: (prev.aiDailyTasks ?? []).map((t) =>
          t.id === taskId && t.ownerUid === sessionUid ? { ...t, done: !t.done } : t,
        ),
      }));
      logStudyMinutes(5);
    },
    [sessionUid, persist, logStudyMinutes],
  );

  const creditsTotal = currentPrefs.creditsTotal ?? 100;
  const creditsRemaining = Math.max(0, creditsTotal - (currentPrefs.creditsUsed ?? 0));
  const creditsPlan =
    currentUser?.provider === "google"
      ? "Google Free Trial · 100 AI credits"
      : "Starter Free Trial · 100 AI credits";
  const streakDays = currentPrefs.streakDays ?? 0;
  const weeklyMinutes =
    currentPrefs.weeklyMinutes?.length === 7
      ? currentPrefs.weeklyMinutes
      : DEFAULT_PREFS.weeklyMinutes;

  const value: EduClassContextValue = {
    ready,
    convexConnected: Boolean(convexClient),
    googleConfigured,
    googleCallbackUri,
    currentUser,
    currentPrefs,
    signUpWithEmail,
    signInWithEmail,
    signOut,
    completeOnboarding,
    creditsRemaining,
    creditsTotal,
    creditsPlan,
    streakDays,
    weeklyMinutes,
    logStudyMinutes,
    togglePrefItem,
    myDailyTasks,
    replaceDailyTasks,
    toggleDailyTask,
    mySources,
    addTextNote,
    addUploadedPdf,
    toggleSourceActive,
    deleteSource,
    myAiMessages,
    aiThinking,
    askEduClassAi,
    clearAiChat,
    myExamPlans,
    createExamPlan,
    toggleExamPlanStep,
    deleteExamPlan,
    myWhiteboardSessions,
    saveWhiteboardSession,
    groups: db.groups,
    createGroup,
    joinGroup,
    addSubChannel,
    getChannelMessages,
    sendGroupMessage,
    assignedClasses: db.assignedClasses,
    scheduleAssignedClass,
    registeredStudents: db.accounts.filter((a) => a.onboarded),
    friendships: db.friendships,
    sendFriendRequest,
    respondFriendRequest,
    customQuizRooms: db.customQuizRooms,
    createQuizRoom,
    submitQuizScore,
    getLeaderboard,
  };

  const inner = <EduClassContext.Provider value={value}>{children}</EduClassContext.Provider>;
  if (convexClient) {
    return <ConvexProvider client={convexClient}>{inner}</ConvexProvider>;
  }
  return inner;
}

export function useEduClass() {
  const ctx = useContext(EduClassContext);
  if (!ctx) throw new Error("useEduClass must be used inside EduClassProvider");
  return ctx;
}
