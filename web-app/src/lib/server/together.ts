import "server-only";
import { randomInt } from "node:crypto";
import { ConvexError } from "convex/values";
import { cleanQuestions } from "@/lib/clean";
import { classLink, readCode } from "@/lib/codes";
import { subjectById } from "@/lib/subjects";
import { allow, callTogether } from "./db";
import { TutorError } from "./gemini";
import { str } from "./request";

// No 0, O, 1, I or L: these get read out loud and copied by hand.
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const code = (kind: "F" | "G") => `${kind}-${Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("")}`;
const pin = () => String(randomInt(100_000, 1_000_000));

type Body = Record<string, unknown>;
type Args = Record<string, unknown>;
interface Action {
  kind: "query" | "mutation";
  args: (b: Body) => Args;
  /** Uses allowed in ten minutes */
  limit?: number;
  /** Works before signing in */
  guest?: true;
}

const need = (value: string, problem: string) => {
  if (!value) throw new TutorError(problem, 400);
  return value;
};
const id = (v: unknown) => str(v, 60);
const name = (b: Body) => str(b.name, 40).replace(/\s+/g, " ") || "Student";
const given = (b: Body, kind: "friend" | "group" | "quiz") => {
  const read = readCode(str(b.code, 40));
  if (read?.kind !== kind) throw new TutorError("That code does not look right. Check it and try again.", 400);
  return read.code;
};

const ACTIONS: Record<string, Action> = {
  hello: { kind: "mutation", args: (b) => ({ name: name(b), code: code("F") }) },
  home: { kind: "query", args: () => ({}) },
  askFriend: { kind: "mutation", limit: 15, args: (b) => ({ code: given(b, "friend") }) },
  answerFriend: {
    kind: "mutation",
    args: (b) => ({ other: id(b.other), answer: b.answer === "yes" || b.answer === "block" ? b.answer : "remove" }),
  },
  matchSubjects: {
    kind: "mutation",
    limit: 30,
    args: (b) => ({
      subjects: (Array.isArray(b.subjects) ? b.subjects : [])
        .slice(0, 30)
        .map(id)
        .filter((s) => s && subjectById(s).id === s),
    }),
  },
  rotateCode: { kind: "mutation", limit: 15, args: (b) => ({ group: id(b.group), code: code("G") }) },
  board: { kind: "query", args: (b) => ({ group: id(b.group) }) },
  publish: {
    kind: "mutation",
    limit: 50,
    args: (b) => {
      const kind = b.kind;
      if (kind !== "question" && kind !== "answer" && kind !== "note" && kind !== "resource")
        throw new TutorError("Choose a post type.", 400);
      const text = need(str(b.text, 6000), "Write something first.");
      if (kind === "resource") {
        let url;
        try {
          url = new URL(text);
        } catch {}
        if (!url || url.protocol !== "https:" || url.username || url.password || /\s/.test(text))
          throw new TutorError("Paste a secure https:// link.", 400);
      }
      return {
        group: id(b.group),
        kind,
        title: kind === "answer" ? "" : need(str(b.title, 100), "Add a title."),
        text,
        thread: id(b.thread),
      };
    },
  },
  makeGroup: {
    kind: "mutation",
    limit: 15,
    args: (b) => ({
      name: need(str(b.title, 50), "Give the group a name."),
      code: code("G"),
      parent: id(b.parent) || null,
      subjectId: b.subjectId ? subjectById(id(b.subjectId)).id : "",
      teacher: b.teacher === true,
      people: (Array.isArray(b.people) ? b.people : []).slice(0, 200).map(id).filter(Boolean),
    }),
  },
  putInSubgroup: { kind: "mutation", args: (b) => ({ group: id(b.group), person: id(b.person) }) },
  joinGroup: { kind: "mutation", limit: 15, args: (b) => ({ code: given(b, "group"), parentRole: b.parentRole === true }) },
  leave: { kind: "mutation", args: (b) => ({ group: id(b.group), person: id(b.person), code: code("G") }) },
  makeAdmin: { kind: "mutation", args: (b) => ({ group: id(b.group), person: id(b.person) }) },
  group: { kind: "query", args: (b) => ({ group: id(b.group) }) },
  say: { kind: "mutation", limit: 120, args: (b) => ({ group: id(b.group), text: need(str(b.text, 1000), "Write something first.") }) },
  dropMessage: { kind: "mutation", args: (b) => ({ message: id(b.message) }) },
  makeClass: {
    kind: "mutation",
    limit: 20,
    args: (b) => {
      const at = Number(b.at);
      const now = Date.now();
      if (!Number.isFinite(at) || at < now - 3_600_000 || at > now + 400 * 86_400_000)
        throw new TutorError("Choose a date and time that is still to come.", 400);
      return {
        group: id(b.group),
        subjectId: subjectById(id(b.subjectId)).id,
        title: need(str(b.title, 80), "Say what the class is about."),
        at,
        link: need(classLink(str(b.link, 400)) ?? "", "Paste a Google Meet, Zoom or Microsoft Teams link."),
      };
    },
  },
  moveClass: { kind: "mutation", args: (b) => ({ id: id(b.id), to: b.to === "live" ? "live" : "over" }) },
  makeQuiz: {
    kind: "mutation",
    limit: 15,
    guest: true,
    args: (b) => {
      const questions = cleanQuestions(b).slice(0, 10);
      if (questions.length < 3) throw new TutorError("There were not enough questions to play with. Try again.", 400);
      return { name: name(b), code: pin(), title: need(str(b.title, 80), "Choose a topic first."), questions: JSON.stringify(questions) };
    },
  },
  joinQuiz: { kind: "mutation", limit: 30, guest: true, args: (b) => ({ name: name(b), code: given(b, "quiz") }) },
  quiz: { kind: "query", guest: true, args: (b) => ({ code: given(b, "quiz") }) },
  answerQuiz: {
    kind: "mutation",
    guest: true,
    args: (b) => ({
      code: given(b, "quiz"),
      turn: Math.floor(Number(b.turn)) || 0,
      chosen: Math.max(0, Math.min(3, Math.floor(Number(b.chosen)) || 0)),
    }),
  },
  nextQuestion: { kind: "mutation", guest: true, args: (b) => ({ code: given(b, "quiz"), turn: Math.floor(Number(b.turn)) || 0 }) },
};

export async function together(uid: string, guest: boolean, body: Body): Promise<unknown> {
  const key = String(body.action);
  const action = Object.hasOwn(ACTIONS, key) ? ACTIONS[key] : null;
  if (!action) throw new TutorError("Unknown request.", 400);
  if (guest && !action.guest) throw new TutorError("Sign in to use groups and friends.", 403);
  const args = action.args(body);
  if (action.limit && !(await allow(`${key}:${uid}`, action.limit, 600_000))) {
    throw new TutorError("That is a lot in a short time. Wait ten minutes, then try again.", 429);
  }
  try {
    const result = await callTogether(action.kind, key, { uid, ...args });
    return key === "makeQuiz" ? { code: args.code } : (result ?? null);
  } catch (err) {
    if (err instanceof ConvexError) throw new TutorError(String(err.data), 400);
    throw err;
  }
}
