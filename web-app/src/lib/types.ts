export type Feeling = "hard" | "okay" | "good";
export type Stage = "talk" | "learn" | "try" | "check";

export interface Profile {
  name: string;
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
}

export interface Material {
  title: string;
  subjectId: string;
  text: string;
  from: "pdf" | "photo" | "note" | "starter";
  topicsReady: boolean;
  /** Shown when only part of a file could be read */
  notice?: string;
  createdAt: number;
}

export interface Topic {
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

export interface Activity {
  seconds: number;
}

export interface TutorContext {
  profile: Pick<
    Profile,
    "name" | "form" | "programme" | "subjects" | "feelings" | "examDate" | "struggles"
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
