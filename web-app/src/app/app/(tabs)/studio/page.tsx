"use client";
import Link from "next/link";
import {
  Route,
  Timer,
  Repair,
  Library,
  Camera,
  School,
  Trophy,
  Bulb,
  SquarePen,
  ArrowRight,
  Group,
  Users,
  Practice,
} from "@/components/icons";
import { useProfile, useSession } from "@/lib/session";
export default function Studio() {
  const role = useProfile().role;
  const { owner } = useSession();
  const isTeacher = role === "teacher" || Boolean(owner);
  const allTools = [
    ["exam", "WASSCE & BECE simulator", "AI topic papers, Paper 1 & 2, A1–F9 grading", Timer, true],
    ["custom-quiz", "Custom timed quiz", "Build your own quiz, set a timer & AI marks it", Practice, true],
    ["cheatsheet", "Formula & cram sheets", "WAEC formulas, active-recall blur & AI revision sheets", Bulb, true],
    ["coach", "Study coach", "Make a plan for today", Route, true],
    ["tracker", "Curriculum progress", "Track mastery by subject", Library, true],
    ["mistakes", "Mistake book", "Review missed questions", Repair, true],
    ["scan", "Scan a page", "Explain, translate or practise", Camera, true],
    ["lab", "STEM lab", "Run a virtual experiment", Bulb, true],
    ["careers", "Pathfinder", "Explore courses and careers", School, true],
    ["wrapped", "My recap", "Share a study milestone", Trophy, true],
    ["teacher", "Teacher assistant", "Prepare classroom resources", SquarePen, isTeacher],
    ["/app/together", "Study rooms", "Study with friends and classmates", Group, true],
    ["/app/community", "Communities", "Find public boards and school news", Users, true],
    ["/app/competitions", "Competitions", "Compete for your school", Trophy, true],
    ["/app/family", "Family reports", "Review this week’s classwork", Users, role === "parent" || role === "student" || Boolean(owner)],
  ] as const;
  const tools = allTools.filter((t) => t[4]);
  const first = role === "teacher" ? "teacher" : role === "parent" ? "/app/family" : "exam";
  return (
    <div className="max-w-4xl">
      <h1 className="text-4xl">Study studio</h1>
      <p className="mt-2 text-ink-2">
        Scoped to your {role} workspace — jump straight into AI exams, custom timed quizzes, and study tools.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {[...tools]
          .sort((a, b) => Number(b[0] === first) - Number(a[0] === first))
          .map(([path, title, desc, Icon], i) => (
            <Link
              key={path}
              href={path.startsWith("/") ? path : "/app/studio/" + path}
              className={
                "press flex items-center gap-4 rounded-3xl border border-line p-5 hover:bg-wash " +
                (i === 0 ? "bg-wash sm:col-span-2" : "")
              }
            >
              <Icon className="size-7 shrink-0" />
              <div className="flex-1">
                <h2 className="text-xl">{title}</h2>
                <p className="text-sm text-ink-2">{desc}</p>
              </div>
              <ArrowRight className="size-4" />
            </Link>
          ))}
      </div>
    </div>
  );
}
