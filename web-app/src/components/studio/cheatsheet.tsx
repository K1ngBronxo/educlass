"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "@/lib/session";
import { useAll } from "@/lib/vault";
import { resources } from "@/lib/curriculum";
import { curriculumIds, subjectById } from "@/lib/subjects";
import { FORMULA_SHEETS, searchFormulas } from "@/lib/formulas-gh";
import { ArrowRight, Bulb } from "@/components/icons";
import { StudyText } from "../study-text";
import { Button, Choice, Field, SelectField } from "../ui";
import { Save, Subject, useAI } from "./shared";

export function CheatSheet() {
  const router = useRouter();
  const profile = useProfile();
  const materials = useAll("material");
  const ai = useAI("cheatsheet");

  const [tab, setTab] = useState<"reference" | "cram">("reference");

  // Offline WAEC formula reference state
  const orderedSheets = useMemo(() => {
    const mine = new Set(profile.subjects);
    return [...FORMULA_SHEETS].sort((a, b) => Number(mine.has(b.subjectId)) - Number(mine.has(a.subjectId)));
  }, [profile.subjects]);

  const [refSubject, setRefSubject] = useState<string>(
    () => orderedSheets.find((s) => profile.subjects.includes(s.subjectId))?.subjectId ?? orderedSheets[0].subjectId,
  );
  const [search, setSearch] = useState("");
  const [recallMode, setRecallMode] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const visibleFormulas = useMemo(() => searchFormulas(refSubject, search), [refSubject, search]);
  const revealedCount = visibleFormulas.filter((f) => revealed[f.id]).length;

  function toggleReveal(id: string) {
    setRevealed((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function revealAll(show: boolean) {
    const next: Record<string, boolean> = {};
    if (show) {
      for (const f of visibleFormulas) next[f.id] = true;
    }
    setRevealed(next);
  }

  // AI Night-Before-Exam Cram Sheet state
  const [cramSource, setCramSource] = useState<"curriculum" | "library">("curriculum");
  const [cramSubject, setCramSubject] = useState(() => profile.subjects[0] || "core_maths");
  const curriculumTopics = useMemo(() => {
    const ids = curriculumIds([cramSubject]);
    const list = resources
      .filter((r) => ids.includes(r.subject) && r.kind === "learner")
      .flatMap((r) => r.topics);
    return [...new Set(list)];
  }, [cramSubject]);

  const [selectedTopic, setSelectedTopic] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [selectedMaterialId, setSelectedMaterialId] = useState(() => materials[0]?.id ?? "");

  const activeMaterial = materials.find((m) => m.id === selectedMaterialId) ?? materials[0];
  const effectiveTopic =
    cramSource === "library"
      ? activeMaterial?.title ?? ""
      : customTopic.trim() || selectedTopic || curriculumTopics[0] || "";
  const effectiveSubjectId = cramSource === "library" && activeMaterial ? activeMaterial.subjectId : cramSubject;

  function buildCramSheet() {
    if (cramSource === "library") {
      if (!activeMaterial) return;
      const subjectName = subjectById(activeMaterial.subjectId).name;
      ai.ask(
        `Build a crisp 1-page Night-Before-Exam WAEC revision cram sheet for ${subjectName} based on my Library note titled "${activeMaterial.title}".\n\n` +
          `Format with clear headings:\n` +
          `1. **Must-Know Formulas & Definitions** (use LaTeX $...$ and $$...$$ for equations)\n` +
          `2. **High-Yield Exam Methods** (3 concise step-by-step patterns)\n` +
          `3. **Top 3 WAEC Examiner Traps** (common mistakes to avoid)\n` +
          `4. **5 Rapid Night-Before Self-Check Questions** (with one-line answers)\n\n` +
          `Source notes:\n${activeMaterial.text.slice(0, 3500)}`,
      );
      return;
    }

    const topicName = effectiveTopic || subjectById(cramSubject).name;
    const subjectName = subjectById(cramSubject).name;
    ai.ask(
      `Build a crisp 1-page Night-Before-Exam WAEC/NaCCA revision cram sheet for Ghana SHS ${subjectName} on the topic "${topicName}".\n\n` +
        `Keep it ultra-concise, accurate, and exam-ready with these four sections:\n` +
        `1. **Must-Know Formulas & Key Definitions** (use KaTeX $...$ and $$...$$ cleanly)\n` +
        `2. **3 High-Yield Worked Steps** (patterns WAEC repeats)\n` +
        `3. **Top 3 WAEC Examiner Traps** (exact mistakes that cost method marks)\n` +
        `4. **5 Rapid Self-Check Questions** (with one-line answers)`,
    );
  }

  function quizFromSheet(subjectId: string, topic: string, notes: string) {
    try {
      sessionStorage.setItem(
        "educlass:custom-quiz-seed",
        JSON.stringify({
          subjectId,
          topic: topic.slice(0, 90),
          notes: notes.slice(0, 2400),
          questionCount: 5,
          durationMinutes: 10,
        }),
      );
    } catch {}
    router.push("/app/studio/custom-quiz");
  }

  return (
    <>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Revision sheet mode">
        <Button
          role="tab"
          aria-selected={tab === "reference"}
          look={tab === "reference" ? "solid" : "soft"}
          onClick={() => setTab("reference")}
        >
          Offline WAEC formulas
        </Button>
        <Button
          role="tab"
          aria-selected={tab === "cram"}
          look={tab === "cram" ? "solid" : "soft"}
          onClick={() => setTab("cram")}
        >
          AI night-before cram sheet
        </Button>
      </div>

      {tab === "reference" ? (
        <section className="grid gap-4">
          <div className="grid gap-3 rounded-3xl border border-line bg-wash p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                label="WAEC subject"
                value={refSubject}
                onChange={(e) => {
                  setRefSubject(e.target.value);
                  setRevealed({});
                }}
              >
                <option value="all">All 8 curated subjects</option>
                {orderedSheets.map((s) => (
                  <option key={s.subjectId} value={s.subjectId}>
                    {s.label} ({s.items.length})
                  </option>
                ))}
              </SelectField>
              <Field
                label="Filter formulas"
                placeholder="e.g. quadratic, Ohm, pH, elasticity..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <Choice
                  on={recallMode}
                  onClick={() => {
                    setRecallMode((v) => !v);
                    setRevealed({});
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    <Bulb className="size-5" />
                    Active-recall blur: {recallMode ? "ON" : "OFF"}
                  </span>
                </Choice>
                {recallMode && visibleFormulas.length > 0 && (
                  <Button look="plain" onClick={() => revealAll(revealedCount < visibleFormulas.length)}>
                    {revealedCount < visibleFormulas.length ? "Reveal all" : "Blur all"}
                  </Button>
                )}
              </div>
              {recallMode && (
                <span className="text-sm font-medium text-ink-2 tabular-nums">
                  {revealedCount} of {visibleFormulas.length} revealed
                </span>
              )}
            </div>
            {recallMode && (
              <p className="text-sm text-ink-2">
                Test yourself before peeking: read the title and “When to use”, recall the formula aloud, then tap the
                blurred box to check.
              </p>
            )}
          </div>

          {visibleFormulas.length === 0 ? (
            <p className="rounded-3xl bg-wash p-6 text-center text-ink-2">
              No formulas match “{search}”. Try switching to “All 8 curated subjects” or clearing the filter.
            </p>
          ) : (
            <div className="grid gap-3">
              {visibleFormulas.map((item) => {
                const isHidden = recallMode && !revealed[item.id];
                return (
                  <article key={item.id} className="grid gap-3 rounded-3xl border border-line bg-bg p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">
                          {item.subjectLabel} · {item.topic}
                        </p>
                        <h2 className="mt-0.5 font-display text-xl">{item.title}</h2>
                      </div>
                      {recallMode && (
                        <button
                          type="button"
                          onClick={() => toggleReveal(item.id)}
                          className="press rounded-full bg-wash px-3 py-1 text-xs font-semibold text-ink hover:bg-press"
                        >
                          {isHidden ? "Reveal" : "Hide"}
                        </button>
                      )}
                    </div>

                    {isHidden ? (
                      <button
                        type="button"
                        onClick={() => toggleReveal(item.id)}
                        aria-label={`Reveal formula for ${item.title}`}
                        className="press relative overflow-hidden rounded-2xl border border-dashed border-edge bg-wash px-4 py-5 text-left"
                      >
                        <div className="pointer-events-none select-none opacity-35 blur-md" aria-hidden="true">
                          <StudyText text={item.formula} />
                        </div>
                        <span className="absolute inset-0 grid place-items-center text-sm font-semibold text-ink">
                          Tap to reveal formula
                        </span>
                      </button>
                    ) : (
                      <div className="overflow-x-auto rounded-2xl bg-wash px-4 py-3">
                        <StudyText text={item.formula} />
                      </div>
                    )}

                    <div className="text-sm text-ink-2">
                      <strong className="text-ink">When to use: </strong>
                      <StudyText text={item.whenToUse} className="inline [&>p]:inline" />
                    </div>

                    <div className="rounded-2xl bg-gold-wash px-4 py-2.5 text-sm text-ink">
                      <strong>WAEC exam trap: </strong>
                      <StudyText text={item.examTrap} className="inline [&>p]:inline" />
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {refSubject !== "all" && visibleFormulas.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-wash p-5">
              <p className="text-sm text-ink-2">
                Ready to lock in <strong className="text-ink">{subjectById(refSubject).name}</strong> formulas under
                exam timing?
              </p>
              <Button
                onClick={() =>
                  quizFromSheet(
                    refSubject,
                    `${subjectById(refSubject).name} formula drill`,
                    `Test application of key WAEC formulas: ${visibleFormulas.map((f) => f.title).join(", ")}.`,
                  )
                }
              >
                Quiz me on these formulas <ArrowRight className="size-4" />
              </Button>
            </div>
          )}
        </section>
      ) : (
        <section className="grid gap-4">
          <div className="grid gap-4 rounded-3xl border border-line bg-wash p-5">
            <div>
              <h2 className="font-display text-2xl">Night-before-exam cram sheet</h2>
              <p className="mt-1 text-sm text-ink-2">
                Generate a concise 1-page WAEC revision sheet from any curriculum topic or one of your Library notes.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Choice on={cramSource === "curriculum"} onClick={() => setCramSource("curriculum")}>
                Curriculum topic
              </Choice>
              <Choice on={cramSource === "library"} onClick={() => setCramSource("library")}>
                My Library note ({materials.length})
              </Choice>
            </div>

            {cramSource === "curriculum" ? (
              <div className="grid gap-3">
                <Subject
                  value={cramSubject}
                  pick={(next) => {
                    setCramSubject(next);
                    setSelectedTopic("");
                  }}
                />
                {curriculumTopics.length > 0 && (
                  <SelectField
                    label="Pick a curriculum topic"
                    value={selectedTopic || curriculumTopics[0]}
                    onChange={(e) => {
                      setSelectedTopic(e.target.value);
                      setCustomTopic("");
                    }}
                  >
                    {curriculumTopics.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </SelectField>
                )}
                <Field
                  label="Or type a specific topic"
                  placeholder="e.g. Organic Chemistry isomerism, Simultaneous equations..."
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                />
              </div>
            ) : materials.length > 0 ? (
              <SelectField
                label="Choose a note from your Library"
                value={activeMaterial?.id ?? ""}
                onChange={(e) => setSelectedMaterialId(e.target.value)}
              >
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({subjectById(m.subjectId).name})
                  </option>
                ))}
              </SelectField>
            ) : (
              <p className="text-sm text-ink-2">
                Your Library has no saved notes yet. Switch to “Curriculum topic” above or add notes in Library first.
              </p>
            )}

            <Button
              disabled={ai.busy || (cramSource === "library" && !activeMaterial)}
              onClick={buildCramSheet}
            >
              {ai.busy ? "Building cram sheet..." : "Build 1-page cram sheet"}
            </Button>
          </div>

          {ai.output}

          {ai.answer && !ai.busy && (
            <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-line bg-wash p-4">
              <Save
                title={`Cram sheet · ${effectiveTopic || subjectById(effectiveSubjectId).name}`}
                subject={effectiveSubjectId}
                text={ai.answer}
              />
              <Button
                onClick={() =>
                  quizFromSheet(
                    effectiveSubjectId,
                    effectiveTopic || `${subjectById(effectiveSubjectId).name} cram sheet`,
                    ai.answer,
                  )
                }
              >
                Quiz me on this sheet <ArrowRight className="size-4" />
              </Button>
            </div>
          )}
        </section>
      )}
    </>
  );
}

export default CheatSheet;
