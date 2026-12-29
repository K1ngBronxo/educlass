"use client";
import { useStudyClock } from "@/lib/hooks";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { ArrowLeft } from "@/components/icons";
const entries = {
  coach: ["Study coach", dynamic(() => import("@/components/studio/learn").then((m) => m.Coach))],
  tracker: ["Curriculum progress", dynamic(() => import("@/components/studio/learn").then((m) => m.Tracker))],
  mistakes: ["Mistake book", dynamic(() => import("@/components/studio/learn").then((m) => m.Mistakes))],
  exam: ["Exam simulator", dynamic(() => import("@/components/studio/exam"))],
  scan: ["Scan a page", dynamic(() => import("@/components/studio/assistant").then((m) => m.Scan))],
  teacher: ["Teacher assistant", dynamic(() => import("@/components/studio/assistant").then((m) => m.Teacher))],
  careers: ["Pathfinder", dynamic(() => import("@/components/studio/explore").then((m) => m.Careers))],
  wrapped: ["My recap", dynamic(() => import("@/components/studio/explore").then((m) => m.Recap))],
  lab: ["STEM lab", dynamic(() => import("@/components/studio/explore").then((m) => m.Lab))],
} as const;
export default function Tool() {
  useStudyClock();
  const { tool } = useParams<{ tool: string }>();
  const [title, Panel] = entries[Object.hasOwn(entries, tool) ? (tool as keyof typeof entries) : "coach"];
  return (
    <div className="mx-auto grid max-w-2xl grid-cols-1 gap-5">
      <Link className="flex items-center gap-2 font-semibold" href="/app/studio">
        <ArrowLeft className="size-4" />
        Study studio
      </Link>
      <h1 className="text-4xl">{title}</h1>
      <Panel />
    </div>
  );
}
