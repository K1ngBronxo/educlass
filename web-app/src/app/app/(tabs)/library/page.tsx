"use client";

import { FileText, Plus, SubjectIcon } from "@/components/icons";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AddNotes, StarterNotes } from "@/components/add-notes";
const Books = dynamic(() => import("@/components/library-extra").then(m=>m.Books));
const Videos = dynamic(() => import("@/components/library-extra").then(m=>m.Videos));
import { Segments } from "@/components/segments";
import { Button, Sheet } from "@/components/ui";
import { useProfile } from "@/lib/session";
import { mySubjects, subjectById } from "@/lib/subjects";
import { useAll } from "@/lib/vault";

const CurriculumLibrary=dynamic(()=>import("@/components/curriculum-library"));

export default function LibraryPage() {
  return (
    <Suspense>
      <Library />
    </Suspense>
  );
}

function Library() {
  const router = useRouter();
  const materials = useAll("material");
  const topics = useAll("topic");
  const profile = useProfile();
  const { subjects } = profile;
  const params=useSearchParams();
  const [view, setView] = useState<"notes" | "videos" | "books" | "curriculum">(params.get("tab")==="curriculum"?"curriculum":"notes");
  const [adding, setAdding] = useState(params.get("add") === "1");

  const bySubject = new Map<string, typeof materials>();
  for (const m of [...materials].sort((a, b) => b.createdAt - a.createdAt)) {
    bySubject.set(m.subjectId, [...(bySubject.get(m.subjectId) ?? []), m]);
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[34px] md:text-[44px]">Library</h1>
        {view === "notes" && materials.length > 0 && (
          <Button onClick={() => setAdding(true)}>
            <Plus className="size-5" /> Add notes
          </Button>
        )}
      </div>

      <Segments
        label="Library"
        value={view}
        onChange={setView}
        className="mt-5 [&_button]:px-1 max-sm:[&_button]:text-sm"
        options={[
          { id: "notes", name: "Notes" },
          {id:"curriculum",name:"Curriculum"},
          { id: "videos", name: "Videos" },
          { id: "books", name: "Books" },
        ]}
      />
      {view==="curriculum" && <CurriculumLibrary/>}
      {view === "videos" && (
        <div className="mt-7">
          <Videos topics={topics} />
        </div>
      )}
      {view === "books" && (
        <div className="mt-7">
          <Books mine={mySubjects(profile)} />
        </div>
      )}
      <div hidden={view !== "notes"}>
        <button className="press mt-6 flex w-full items-center justify-between gap-4 rounded-3xl bg-wash p-5 text-left" onClick={()=>setView("curriculum")}>
          <span><strong className="block text-lg">Ghana curriculum</strong><span className="text-sm text-ink-2">Find learner books and sections for your year</span></span>
          <FileText className="size-7 shrink-0"/>
        </button>
        {materials.length === 0 && (
          <div className="mt-7">
            <p className="mb-7 max-w-[52ch] text-[18px] text-ink-2">
              Add what your teacher gave you. EduClass reads it, splits it into topics and teaches from your own notes.
            </p>
            <AddNotes subjects={subjects} onAdded={(id) => router.push(`/app/library/${id}`)} />
          </div>
        )}

        {[...bySubject].map(([subjectId, list]) => (
          <section key={subjectId} className="mt-9">
            <h2 className="flex items-center gap-2.5 text-[22px]">
              <SubjectIcon id={subjectId} className="size-7" />
              {subjectById(subjectId).name}
            </h2>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {list.map((m) => {
                const mine = topics.filter((t) => t.materialId === m.id);
                const secure = mine.filter((t) => (t.mastery ?? 0) >= 0.8).length;
                return (
                  <li key={m.id}>
                    <Link href={`/app/library/${m.id}`} className="group flex items-center gap-3 py-4">
                      <FileText className="size-6 shrink-0" />
                      <span className="min-w-0 flex-1 truncate text-[18px] font-medium underline-offset-4 group-hover:underline">{m.title}</span>
                      <span className="shrink-0 text-[15px] text-ink-2">{m.topicsReady ? `${secure} of ${mine.length} secure` : "Needs topics"}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <section className="mt-14">
          <h2 className="text-[22px]">Starter notes</h2>
          <p className="mt-1 mb-4 text-ink-2">Short summaries for your course, to begin with if you have nothing to upload yet.</p>
          <StarterNotes />
        </section>
      </div>

      <Sheet open={adding && materials.length > 0} onClose={() => setAdding(false)} title="Add notes">
        <AddNotes subjects={subjects} onAdded={(id) => router.push(`/app/library/${id}`)} />
      </Sheet>
    </div>
  );
}
