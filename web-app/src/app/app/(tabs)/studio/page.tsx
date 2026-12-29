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
} from "@/components/icons";
import { useProfile } from "@/lib/session";
export default function Studio() {
  const role = useProfile().role;
  const tools = [
    ["coach", "Study coach", "Make a plan for today", Route],
    ["tracker", "Curriculum progress", "Track mastery by subject", Library],
    ["exam", "Exam simulator", "Timed WASSCE and BECE practice", Timer],
    ["mistakes", "Mistake book", "Review missed questions", Repair],
    ["scan", "Scan a page", "Explain, translate or practise", Camera],
    ["lab", "STEM lab", "Run a virtual experiment", Bulb],
    ["careers", "Pathfinder", "Explore courses and careers", School],
    ["wrapped", "My recap", "Share a study milestone", Trophy],
    ["teacher", "Teacher assistant", "Prepare classroom resources", SquarePen],
    ["/app/together", "Study rooms", "Study with friends and classmates", Group],
    ["/app/community", "Communities", "Find public boards and school news", Users],
    ["/app/competitions", "Competitions", "Compete for your school", Trophy],
    ["/app/family", "Family reports", "Review this week’s classwork", Users],
  ] as const;
  const first = role === "teacher" ? "teacher" : role === "parent" ? "/app/family" : "coach";
  return (
    <div className="max-w-4xl">
      <h1 className="text-4xl">Study studio</h1>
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
