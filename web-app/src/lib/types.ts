export type Feeling = "hard" | "okay" | "good";
export type Stage = "talk" | "learn" | "try" | "check";

export type Role = "student" | "parent" | "teacher" | "other";
export type Need = "test" | "grades" | "wassce";
export type Worry = "unknown" | "much" | "apply" | "forget" | "panic";
export type Style = "calm" | "clear" | "lively";
export type StudyTime = "dawn" | "morning" | "midday" | "afternoon" | "evening" | "night";

export interface Profile {
  name: string;
  /** Who is setting this up. A parent answers for their child, so `name` is the child. */
  role: Role;
  heardFrom: string;
  /** Null when they would rather not say, or when it does not apply */
  age: number | null;
  need: Need | "";
  /** 0 calm to 100 panicking, null until they answer */
  stress: number | null;
  worry: Worry | "";
  /** The WASSCE grade they are aiming for */
  goal: string;
  studyTime: StudyTime | "";
  style: Style;
  school: string;
  form: string;
  programme: string;
  subjects: string[];
  feelings: Record<string, Feeling>;
  /** YYYY-MM-DD, empty when the student is not sure yet */
  examDate: string;
  minutesPerDay: number;
  /** In the student's own words */
  struggles: string;
  /** Things the tutor has noticed. The student can remove any of them. */
  notes: { id: string; text: string; at: number }[];
  onboarded: boolean;
  /** A code from lib/avatar, empty until they make one */
  avatar: string;
}

export interface Material {
  title: string;
  subjectId: string;
  text: string;
  from: "pdf" | "photo" | "note" | "starter";
  topicsReady: boolean;
  /** Shown when only part of a file could be read */
  curriculumPath?: string;
  notice?: string;
  /** The original, kept in this person's own file space */
  file?: { id: string; name: string; kind: string; size: number };
  createdAt: number;
}

export interface Topic {
  curriculumYear?:number;
  title: string;
  summary: string;
  subjectId: string;
  materialId: string | null;
  pages: number[];
  order: number;
  /** True when it comes from what the student said they struggle with */
  asked: boolean;
  stage: Stage | null;
  /** 0 to 1, null until the first check */
  mastery: number | null;
  lastScore: { right: number; total: number } | null;
  level: number;
  /** ms timestamp, null until the first check */
  nextReview: number | null;
  lastStudied: number | null;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: "student" | "tutor";
  text: string;
  /** Small preview only. The full photo is never stored. */
  photo?: string;
  stage?: Stage;
}

export interface Chat {
  title: string;
  messages: ChatMessage[];
  createdAt: number;
}

export interface Question {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Attempt extends Question {
  reviewAt?:number; reviewLevel?:number;
  topicId: string;
  chosen: number;
  at: number;
  /** Set once a missed question is later answered correctly */
  fixed: boolean;
}

export interface Card {
  topicId: string;
  front: string;
  back: string;
  level: number;
  due: number;
}

/** The best result in one game: points, or seconds for matching. */
export interface Best {
  value: number;
}

export interface Activity {
  seconds: number;
}

export interface TutorContext {
  profile: Pick<
    Profile,
    | "name"
    | "role"
    | "age"
    | "need"
    | "stress"
    | "worry"
    | "goal"
    | "style"
    | "form"
    | "programme"
    | "subjects"
    | "feelings"
    | "examDate"
    | "struggles"
  > & { notes: string[] };
  topic?: {
    title: string;
    summary: string;
    subject: string;
    mastery: number | null;
    missed: string[];
  };
  material?: { title: string; text: string };
}
