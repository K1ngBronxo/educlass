"use client";
import { useStudyClock } from "@/lib/hooks";
import { useProfile, useSession } from "@/lib/session";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { ArrowLeft } from "@/components/icons";
import { LinkButton } from "@/components/ui";
const entries = {
  coach: ["Study coach", dynamic(() => import("@/components/studio/learn").then((m) => m.Coach))],
  tracker: ["Curriculum progress", dynamic(() => import("@/components/studio/learn").then((m) => m.Tracker))],
  mistakes: ["Mistake book", dynamic(() => import("@/components/studio/learn").then((m) => m.Mistakes))],
  exam: ["Exam simulator", dynamic(() => import("@/components/studio/exam"))],
  "custom-quiz": ["Custom timed quiz", dynamic(() => import("@/components/studio/custom-quiz"))],
  cheatsheet: ["Formula & cram sheets", dynamic(() => import("@/components/studio/cheatsheet").then((m) => m.CheatSheet))],
  scan: ["Scan a page", dynamic(() => import("@/components/studio/assistant").then((m) => m.Scan))],
  teacher: ["Teacher assistant", dynamic(() => import("@/components/studio/assistant").then((m) => m.Teacher))],
  careers: ["Pathfinder", dynamic(() => import("@/components/studio/explore").then((m) => m.Careers))],
  wrapped: ["My recap", dynamic(() => import("@/components/studio/explore").then((m) => m.Recap))],
  lab: ["STEM lab", dynamic(() => import("@/components/studio/explore").then((m) => m.Lab))],
} as const;
export default function Tool() {
  useStudyClock();
  const { tool } = useParams<{ tool: string }>();
  const profile = useProfile();
  const session = useSession();
  const key = Object.hasOwn(entries, tool) ? (tool as keyof typeof entries) : "coach";
  const [title, Panel] = entries[key];
  const teacherLocked = key === "teacher" && profile.role !== "teacher" && !session.owner;
  return (
    <div className="mx-auto grid max-w-2xl grid-cols-1 gap-5">
      <Link className="flex items-center gap-2 font-semibold" href="/app/studio">
        <ArrowLeft className="size-4" />
        Study studio
      </Link>
      <h1 className="text-4xl">{title}</h1>
      {teacherLocked ? (
        <div className="grid gap-4 rounded-3xl border border-line bg-wash p-6">
          <h2 className="text-2xl">Teacher accounts only</h2>
          <p className="text-ink-2">
            The Teacher Assistant is locked to verified teacher accounts so classroom tools stay scoped to your role.
          </p>
          <div>
            <LinkButton href="/app/studio">Back to Study studio</LinkButton>
          </div>
        </div>
      ) : (
        <Panel />
      )}
    </div>
  );
}
