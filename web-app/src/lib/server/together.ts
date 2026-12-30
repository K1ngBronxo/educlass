import "server-only";
import directory from "@/data/schools.json";
import { randomInt } from "node:crypto";
import { ConvexError } from "convex/values";
import { cleanQuestions } from "@/lib/clean";
import { classLink, type CodeKind, readCode } from "@/lib/codes";
import { isTrack } from "@/lib/tracks";
import { subjectById } from "@/lib/subjects";
import type { VerifiedSession } from "@/lib/auth-server";
import { fileName } from "@/lib/file-kinds";
import { allow, callTogether, stillOpen } from "./db";
import { isOwner } from "./owner";
import { TutorError } from "./gemini";
import { str } from "./request";

// No 0, O, 1, I or L: these get read out loud and copied by hand.
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const code = (kind: "F" | "G" | "S" | "P") => `${kind}-${Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("")}`;
const pin = () => String(randomInt(100_000, 1_000_000));

type Body = Record<string, unknown>;
type Args = Record<string, unknown>;
interface Action {
  /** The file in convex/ it lives in, when that is not together.ts */
  on?: "files" | "schools" | "family" | "campus" | "connect";
  kind: "query" | "mutation";
  args: (b: Body) => Args;
  /** Uses allowed in ten minutes */
  limit?: number;
  /** Works before signing in */
  guest?: true;
  /** For the people who run EduClass */
  owner?: true;
}

const need = (value: string, problem: string) => {
  if (!value) throw new TutorError(problem, 400);
  return value;
};
const id = (v: unknown) => str(v, 60);
const name = (b: Body) => str(b.name, 40).replace(/\s+/g, " ") || "Student";
const given = (b: Body, kind: CodeKind) => {
  const read = readCode(str(b.code, 40));
  if (read?.kind !== kind) throw new TutorError("That code does not look right. Check it and try again.", 400);
  return read.code;
};

const taskWords = (b: Body) => {
  const due = Number(b.due ?? 0);
  if (!Number.isSafeInteger(due) || due < 0) throw new TutorError("Check the deadline and type.", 400);
  return {
    title: need(str(b.title, 100), "Add a title."),
    body: str(b.body, 30000),
    topic: str(b.topic, 60),
    file: id(b.file),
    due,
  };
};

/** The names used in requests, where they differ from the ones in convex/files.ts. */
const NAMES: Record<string, string> = { files: "list", fileChange: "change", fileDrop: "drop", fileSave: "save" };

const ACTIONS: Record<string, Action> = {
  campus:{on:"campus",kind:"query",owner:true,args:b=>({scope:str(b.scope,160)})},
  contribute:{on:"campus",kind:"mutation",limit:5,args:b=>({scope:str(b.scope,160),subject:subjectById(id(b.subject)).id,kind:id(b.kind),text:str(b.text,800),reply:id(b.reply)})},
  bulletinAction:{on:"campus",kind:"mutation",owner:true,limit:60,args:b=>({op:id(b.op),id:id(b.id)})},
  myTag:{on:"connect",kind:"query",args:()=>({}),owner:true},
  claimTag:{on:"connect",kind:"mutation",args:b=>({handle:str(b.handle,40),name:name(b),code:code("F")}),limit:12},
  markRead:{on:"connect",kind:"mutation",args:b=>({other:id(b.other),latest:id(b.latest)})},
  thread:{on:"connect",kind:"query",args:b=>({other:id(b.other),before:Number(b.before)||0})},
  sendDirect:{on:"connect",kind:"mutation",args:b=>({other:id(b.other),text:str(b.text,1001),subject:id(b.subject)}),limit:40},
  flagDirect:{on:"connect",kind:"mutation",args:b=>({message:id(b.message)}),limit:20},
  flags:{on:"connect",kind:"query",owner:true,args:()=>({})},
  resolveFlag:{on:"connect",kind:"mutation",owner:true,args:b=>({message:id(b.message),suspend:b.suspend===true})},
  room:{on:"connect",kind:"query",args:b=>({group:id(b.group)})},
  updateRoom:{on:"connect",kind:"mutation",limit:120,args:b=>({group:id(b.group),revision:Number(b.revision),notes:str(b.notes,4000),minutes:Number(b.minutes)||0,book:id(b.book),page:Number(b.page)||1,drawing:str(b.drawing,30000)})},
  review: { kind: "query", args: (b) => ({ group: id(b.group), submission: id(b.submission) }) },
  coursework: { kind: "query", args: (b) => ({ group: id(b.group) }) },
  enrol: {
    kind: "mutation",
    limit: 200,
    args: (b) => ({ group: id(b.group), label: str(b.label, 48), code: code("G"), cancel: id(b.cancel) }),
  },
  setTask: {
    kind: "mutation",
    limit: 40,
    args: (b) => {
      const kind = String(b.kind);
      if (!["material", "homework", "quiz"].includes(kind)) throw new TutorError("Choose a type of work.", 400);
      const questions =
        kind === "quiz" ? cleanQuestions(b).map(({ prompt, options, answer }) => ({ prompt, options, answer })) : [];
      if (
        kind === "quiz" &&
        (!Array.isArray(b.questions) ||
          !questions.length ||
          questions.length > 10 ||
          questions.length !== b.questions.length)
      )
        throw new TutorError("Each question needs four different answers.", 400);
      return { group: id(b.group), kind, questions, ...taskWords(b) };
    },
  },
  editTask: { kind: "mutation", limit: 60, args: (b) => ({ group: id(b.group), task: id(b.task), ...taskWords(b) }) },
  dropTask: { kind: "mutation", args: (b) => ({ group: id(b.group), task: id(b.task) }) },
  feedbackFor: { kind: "query", args: (b) => ({ group: id(b.group), person: id(b.person) }) },
  reopen: { kind: "mutation", args: (b) => ({ group: id(b.group), submission: id(b.submission) }) },

  files: { on: "files", kind: "query", args: (b) => ({ group: id(b.group) }) },
  fileChange: {
    on: "files",
    kind: "mutation",
    args: (b) => ({ id: id(b.id), name: fileName(b.name), folder: str(b.folder, 40) }),
  },
  fileDrop: { on: "files", kind: "mutation", args: (b) => ({ id: id(b.id) }) },
  fileSave: { on: "files", kind: "mutation", limit: 60, args: (b) => ({ id: id(b.id) }) },

  askSchool: {
    on: "schools",
    kind: "mutation",
    limit: 3,
    args: (b) => {
      const school = need(str(b.name, 140), "Choose your school.");
      const found = directory.schools.find((row) => row[0] === school);
      return {
        name: school,
        region: found ? directory.regions[Number(found[2])] : "",
        post: need(str(b.post, 80), "Say what you do at the school."),
        proof: need(str(b.proof, 500), "Tell us how we can check with the school."),
        code: code("S"),
      };
    },
  },
  joinSchool: { on: "schools", kind: "mutation", limit: 10, args: (b) => ({ code: given(b, "school") }) },
  mySchool: { on: "schools", kind: "query", args: () => ({}) },
  answerStaff: {
    on: "schools",
    kind: "mutation",
    args: (b) => ({
      school: id(b.school),
      person: id(b.person),
      answer: b.answer === "yes" || b.answer === "head" ? b.answer : "remove",
    }),
  },
  newStaffCode: { on: "schools", kind: "mutation", limit: 10, args: (b) => ({ school: id(b.school), code: code("S") }) },
  leaveSchool: { on: "schools", kind: "mutation", args: () => ({}) },
  schoolDesk: { on: "schools", kind: "query", args: () => ({}), owner: true },
  decideSchool: { on: "schools", kind: "mutation", args: (b) => ({ school: id(b.school), yes: b.yes === true }), owner: true },

  family: { on: "family", kind: "query", args: () => ({}) },
  familyCode: { on: "family", kind: "mutation", limit: 10, args: () => ({ code: code("P") }) },
  claimChild: { on: "family", kind: "mutation", limit: 10, args: (b) => ({ code: given(b, "family") }) },
  answerFamily: { on: "family", kind: "mutation", args: (b) => ({ id: id(b.id), yes: b.yes === true }) },
  childReport: { on: "family", kind: "query", args: (b) => ({ id: id(b.id) }) },

  handIn: {
    kind: "mutation",
    limit: 50,
    args: (b) => ({
      task: id(b.task),
      group: id(b.group),
      response: str(b.response, 3000),
      answers: Array.isArray(b.answers) ? b.answers.slice(0, 10) : [],
    }),
  },
  markWork: {
    kind: "mutation",
    limit: 300,
    args: (b) => ({ group: id(b.group), submission: id(b.submission), score: b.score, feedback: str(b.feedback, 800) }),
  },
  contestSettings: {
    kind: "mutation",
    limit: 15,
    args: (b) => {
      const school = str(b.school, 140);
      const found = directory.schools.find((row) => row[0] === school);
      const region = found ? directory.regions[Number(found[2])] : "";
      const alias =
        ["Swift", "Golden", "Bright", "Curious", "Bold", "Nimble"][randomInt(6)] +
        " " +
        ["Falcon", "Comet", "Orca", "Lion", "Lynx", "Owl"][randomInt(6)] +
        " " +
        randomInt(100, 1000);
      return { school: found ? school : "", region, alias, visible: b.visible === true, icon: randomInt(6) };
    },
  },
  arena: {
    kind: "query",
    args: (b) => ({
      monthly: b.monthly === true,
      subject: isTrack(b.subject) ? b.subject : "maths",
      scope: id(b.scope),
      group: id(b.group),
    }),
  },
  compete: {
    kind: "mutation",
    limit: 30,
    args: (b) => ({
      week: id(b.week),
      subject: isTrack(b.subject) ? b.subject : "maths",
      answers: Array.isArray(b.answers) ? b.answers.slice(0, 5) : [],
      attempt: b.attempt,
    }),
  },
  hello: {
    kind: "mutation",
    args: (b) => {
      const role = ["student", "teacher", "parent", "other"].includes(String(b.role))
        ? (String(b.role) as "student" | "teacher" | "parent" | "other")
        : undefined;
      const rawAge = Number(b.age);
      const age = Number.isInteger(rawAge) && rawAge >= 1 && rawAge <= 100 ? rawAge : undefined;
      return {
        name: name(b),
        code: code("F"),
        avatar: str(b.avatar, 20) || undefined,
        ...(role ? { role } : {}),
        ...(age !== undefined ? { age } : {}),
      };
    },
  },
  home: { kind: "query", args: () => ({}) },
  askFriend: { kind: "mutation", limit: 15, args: (b) => ({ code: str(b.code,40).startsWith("@")?str(b.code,40):given(b, "friend") }) },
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
  say: {
    kind: "mutation",
    limit: 120,
    args: (b) => ({ group: id(b.group), text: need(str(b.text, 1000), "Write something first.") }),
  },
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
      return {
        name: name(b),
        code: pin(),
        title: need(str(b.title, 80), "Choose a topic first."),
        questions: JSON.stringify(questions),
      };
    },
  },
  joinQuiz: { kind: "mutation", limit: 30, guest: true, args: (b) => ({ name: name(b), code: given(b, "quiz") }) },
  quiz: { kind: "query", limit: 240, guest: true, args: (b) => ({ code: given(b, "quiz") }) },
  answerQuiz: {
    kind: "mutation",
    limit: 120,
    guest: true,
    args: (b) => ({
      code: given(b, "quiz"),
      turn: Math.floor(Number(b.turn)) || 0,
      chosen: Math.max(0, Math.min(3, Math.floor(Number(b.chosen)) || 0)),
    }),
  },
  nextQuestion: {
    kind: "mutation",
    limit: 120,
    guest: true,
    args: (b) => ({ code: given(b, "quiz"), turn: Math.floor(Number(b.turn)) || 0 }),
  },
};

export async function together(session: VerifiedSession, body: Body): Promise<unknown> {
  const { uid } = session;
  const guest = session.provider === "guest";
  const key = String(body.action);
  const action = Object.hasOwn(ACTIONS, key) ? ACTIONS[key] : null;
  if (process.env.NEXT_PUBLIC_DISABLE_STUDY_CHAT==="true" && ["thread","markRead","sendDirect"].includes(key))throw new TutorError("Study chat is paused.",403);
  if (!action) throw new TutorError("Unknown request.", 400);
  if (guest && !action.guest) throw new TutorError("Sign in to use groups and friends.", 403);
  const args = { ...action.args(body), ...(action.owner ? { owner: isOwner(session) } : {}) };
  // A device signed in before the account was deleted must not keep calling any signed-in action.
  if (!guest && !(await stillOpen(session))) {
    throw new TutorError("This account was deleted. Sign in again to start fresh.", 401);
  }
  if (action.limit && !(await allow(`${key}:${uid}`, action.limit, 600_000))) {
    throw new TutorError("That is a lot in a short time. Wait ten minutes, then try again.", 429);
  }
  try {
    const result = await callTogether(action.kind, NAMES[key] ?? key, { uid, ...args }, action.on);
    return key === "makeQuiz" ? { code: (args as Args).code } : (result ?? null);
  } catch (err) {
    if (err instanceof ConvexError) throw new TutorError(String(err.data), 400);
    throw err;
  }
}
