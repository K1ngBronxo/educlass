"use client";
import { StudyCard } from "@/components/tools";

import { ArrowLeft, FileText, Trash2 } from "@/components/icons";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AIProgressBar } from "@/components/ai-progress";
import { FilePreview } from "@/components/file-preview";
import { StudyText } from "@/components/study-text";
import { Button, IconButton, LinkButton, Meter, Problem, Sheet } from "@/components/ui";
import { call } from "@/lib/together";
import { subjectById } from "@/lib/subjects";
import { findTopics, problemText } from "@/lib/tutor";
import { useAll, useOne, vault } from "@/lib/vault";

export default function MaterialPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const material = useOne("material", id);
  const topics = useAll("topic")
    .filter((t) => t.materialId === id)
    .sort((a, b) => a.order - b.order);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [removing, setRemoving] = useState(false);
  const [original, setOriginal] = useState(false);

  if (!material) {
    return (
      <div>
        <h1 className="text-[34px]">These notes are no longer here</h1>
        <LinkButton href="/app/library" className="mt-5">
          Back to library
        </LinkButton>
      </div>
    );
  }

  async function split() {
    setBusy(true);
    setProblem("");
    try {
      await findTopics(id);
    } catch (err) {
      setProblem(problemText(err));
    } finally {
      setBusy(false);
    }
  }

  function remove() {
    const gone = new Set(topics.map((t) => t.id));
    for (const c of vault.all("card")) if (gone.has(c.topicId)) vault.remove("card", c.id);
    for (const a of vault.all("attempt")) if (gone.has(a.topicId)) vault.remove("attempt", a.id);
    for (const t of gone) {
      vault.remove("lesson", t);
      vault.remove("topic", t);
    }
    // The original goes too. It is only this person's own copy.
    if (material?.file) void call("fileDrop", { id: material.file.id }).catch(() => {});
    vault.remove("material", id);
    router.replace("/app/library");
  }

  return (
    <div className="max-w-3xl">
      <Link href="/app/library" className="inline-flex min-h-11 items-center gap-1.5 text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" /> Library
      </Link>
      <div className="mt-1 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[34px] wrap-anywhere md:text-[44px]">{material.title}</h1>
          <p className="mt-1 text-ink-2">{subjectById(material.subjectId).name}</p>
        </div>
        <IconButton label="Remove these notes" onClick={() => setRemoving(true)}>
          <Trash2 className="size-5" />
        </IconButton>
      </div>
      <div className={`mt-5 grid gap-2 sm:grid-cols-2 ${material.text ? "" : "hidden"}`}>
        <StudyCard tool="read" seed={material.text} />
        <StudyCard tool="map" seed={[material.title,...(topics.length ? topics.map(t=>t.title) : material.text.split("\n"))].join("\n")} />
      </div>
      {material.file && (
        <Button look="soft" className="mt-4" onClick={() => setOriginal(true)}>
          <FileText className="size-5" /> Open the original
        </Button>
      )}
      <FilePreview file={original ? (material.file ?? null) : null} onClose={() => setOriginal(false)} />
      {material.curriculumPath && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-sm text-ink-2">Source: Ghana NaCCA Curriculum</p>
          <LinkButton href="/app/library?tab=curriculum" look="soft">
            Open Curriculum Library
          </LinkButton>
        </div>
      )}
      {material.notice && <Problem text={material.notice} className="mt-5" />}

      {material.text && <section className="mt-8">
        {topics.length > 0 ? (
          <ol className="divide-y divide-line border-y border-line">
            {topics.map((t) => (
              <li key={t.id}>
                <Link href={`/app/learn/${t.id}`} className="group flex items-center gap-5 py-4">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-semibold underline-offset-4 group-hover:underline">{t.title}</span>
                    {t.summary && <span className="block text-[15px] text-ink-2">{t.summary}</span>}
                  </span>
                  <span className="w-20 shrink-0 text-[15px] text-ink-2">
                    {t.stage ? "Started" : t.mastery === null ? "New" : <Meter value={t.mastery} label={`${t.title}, how secure`} />}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        ) : busy ? (
          <AIProgressBar label="Finding topics in your notes" kind="notes" />
        ) : (
          <div>
            <p className="mb-4 max-w-[52ch] text-[18px]">Your notes are saved. Next, split them into topics so your tutor can teach from them.</p>
            {problem ? <Problem text={problem} onRetry={() => void split()} /> : <Button onClick={() => void split()}>Find the topics</Button>}
          </div>
        )}
      </section>}

      {material.text && <details className="mt-10">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Read the notes</summary>
        <StudyText text={material.text.replace(/\[Page (\d+)\]/g, "\n### Page $1\n")} className="mt-3 max-w-[65ch] text-[17px]" />
      </details>}

      <Sheet open={removing} onClose={() => setRemoving(false)} title="Remove these notes?">
        <p className="mb-6 text-ink-2">
          This also removes {topics.length === 1 ? "its topic" : `their ${topics.length} topics`} and your progress on them. It cannot be undone.
        </p>
        <div className="flex gap-2">
          <Button onClick={remove}>Remove</Button>
          <Button look="soft" onClick={() => setRemoving(false)}>
            Keep them
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
