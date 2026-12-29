"use client";

import { FileUp, PenLine, SubjectIcon } from "@/components/icons";
import { useRef, useState } from "react";
import { type StarterPack, startersFor } from "@/data/starter";
import { ACCEPT, MAX_TEXT, readFiles } from "@/lib/files";
import { useProfile, useSession } from "@/lib/session";
import { upload } from "@/lib/uploads";
import { mySubjects, offeredSubjects, subjectById } from "@/lib/subjects";
import { addTopic, findTopics, problemText } from "@/lib/tutor";
import type { Material } from "@/lib/types";
import { newId, useAll, vault } from "@/lib/vault";
import { Button, Field, Problem, SelectField, TextArea, Thinking } from "./ui";

function addStarter(pack: StarterPack, subjectId: string) {
  const id = `starter-${pack.id}`;
  const text = pack.sections
    .map((s, i) => `[Page ${i + 1}]\n${s.heading}\n${s.paragraphs.join("\n")}\nExample: ${s.workedExample}`)
    .join("\n\n");
  vault.put("material", id, {
    title: pack.title,
    subjectId,
    text,
    from: "starter",
    topicsReady: true,
    createdAt: Date.now(),
  });
  const topicIds = pack.sections.map((s, order) =>
    addTopic({ title: s.heading, summary: "", subjectId, materialId: id, pages: [order + 1], order }),
  );
  for (const c of pack.cards) vault.put("card", newId(), { ...c, topicId: topicIds[0], level: 0, due: Date.now() });
}

/** Only the ready-made notes that belong to this student's course. */
export function StarterNotes() {
  const have = useAll("material");
  const mine = startersFor(mySubjects(useProfile()));
  const packs = mine.filter(({ pack }) => !have.some((m) => m.id === `starter-${pack.id}`));
  if (!packs.length) {
    return <p className="text-ink-2">{mine.length ? "You have added all the starter notes for your course." : "There are none for your subjects yet. Add your own notes and your tutor will teach from them."}</p>;
  }
  return (
    <ul className="divide-y divide-line border-y border-line">
      {packs.map(({ pack: p, subjectId }) => (
        <li key={p.id} className="flex items-center gap-4 py-3">
          <SubjectIcon id={subjectId} className="size-7" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{p.title}</p>
            <p className="text-[15px] text-ink-2">{subjectById(subjectId).name}</p>
          </div>
          <Button
            look="soft"
            aria-label={`Add ${p.title}`}
            onClick={() => addStarter(p, subjectId)}
          >
            Add
          </Button>
        </li>
      ))}
    </ul>
  );
}

const NO_SUBJECT = "Choose the subject first, so these notes go to the right place.";

/** Takes a PDF, photos or typed notes and turns them into topics. */
export function AddNotes({ subjects, onAdded }: { subjects: string[]; onAdded: (materialId: string) => void }) {
  const [subjectId, setSubjectId] = useState(subjects.length === 1 ? subjects[0] : "");
  const [typing, setTyping] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const { accounts, session } = useSession();
  const choices = offeredSubjects({ programme: useProfile().programme, subjects });

  async function save(material: Pick<Material, "title" | "text" | "from" | "notice">, original?: File) {
    const id = newId();
    vault.put("material", id, { ...material, subjectId, topicsReady: false, createdAt: Date.now() });
    if (original && accounts && session && session.provider !== "guest") {
      // The original goes up on its own. The notes work without it, so a slow connection never holds anyone back.
      void upload(original).then(
        (file) => vault.patch("material", id, { file }),
        () => {},
      );
    }
    setBusy("Finding the topics");
    // The notes are safe already. If this part fails, the notes page offers to try again.
    await findTopics(id).catch(() => {});
    onAdded(id);
  }

  async function guard(work: () => Promise<void>) {
    setProblem("");
    try {
      await work();
    } catch (err) {
      setProblem(problemText(err));
    } finally {
      setBusy("");
    }
  }

  if (busy) {
    return (
      <div className="grid min-h-48 place-items-center rounded-3xl bg-wash p-6 text-center">
        <Thinking label={busy} />
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <SelectField label="Subject" value={subjectId} onChange={(e) => {
          setSubjectId(e.target.value);
          setProblem("");
        }}>
        <option value="" disabled>
          Choose a subject
        </option>
        {choices.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </SelectField>

      {typing ? (
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void guard(() => save({ title: title.trim(), text: body.trim().slice(0, MAX_TEXT), from: "note" }));
          }}
        >
          <Field label="Title" value={title} maxLength={120} required onChange={(e) => setTitle(e.target.value)} />
          <TextArea label="Your notes" value={body} rows={8} required onChange={(e) => setBody(e.target.value)} />
          <div className="flex gap-2">
            <Button type="submit" disabled={!subjectId || !title.trim() || body.trim().length < 40}>
              Save notes
            </Button>
            <Button look="plain" onClick={() => setTyping(false)}>
              Back
            </Button>
          </div>
        </form>
      ) : (
        <>
          <button
            type="button"
            onClick={() => (subjectId ? input.current?.click() : setProblem(NO_SUBJECT))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void take([...e.dataTransfer.files]);
            }}
            className="press grid min-h-48 place-items-center rounded-3xl border-2 border-dashed border-edge p-6 text-center hover:border-ink hover:bg-wash"
          >
            <span className="grid justify-items-center gap-1.5">
              <FileUp className="mb-2 size-7" />
              <span className="font-display text-[20px] font-semibold">Choose a file or photos</span>
              <span className="text-[15px] text-ink-2">PDF, Word, PowerPoint, or pictures of your notes</span>
            </span>
          </button>
          <Button look="plain" onClick={() => setTyping(true)}>
            <PenLine className="size-4" /> Type or paste notes instead
          </Button>
        </>
      )}
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT}
        className="hidden"
        aria-label="Notes to add"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          void take(files);
        }}
      />
      {problem && <Problem text={problem} />}
    </div>
  );

  async function take(files: File[]) {
    if (!files.length) return;
    if (!subjectId) return setProblem(NO_SUBJECT);
    await guard(async () => {
      setBusy("Opening your notes");
      const result = await readFiles(files, setBusy);
      const name = files[0].name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").trim();
      const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long" });
      await save({
        title: result.from === "photo" ? `Photo notes, ${today}` : name || "My notes",
        text: result.text,
        from: result.from,
        notice: result.note,
      }, files.length === 1 ? files[0] : undefined);
    });
  }
}
