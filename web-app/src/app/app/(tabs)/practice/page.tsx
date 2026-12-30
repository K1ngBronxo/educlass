"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AIProgressBar } from "@/components/ai-progress";
import { ArrowRight, Cards, Group, PenLine, Puzzle, Repair, SubjectIcon, Swipe, Timer, Trophy } from "@/components/icons";
import { ArenaLink, ProgressCards } from "@/components/learning-profile";
import { Button, Field, LinkButton, Meter, Problem, SelectField } from "@/components/ui";
import { backgroundJobs, loadPageDraft, savePageDraft } from "@/lib/background-jobs";
import { resources } from "@/lib/curriculum";
import { distinct, ENOUGH } from "@/lib/games";
import { useStudyPath } from "@/lib/hooks";
import { useProfile } from "@/lib/session";
import { curriculumIds, mySubjects, offeredSubjects, subjectById } from "@/lib/subjects";
import { addTopic } from "@/lib/tutor";
import { useAll, vault } from "@/lib/vault";

const PRACTICE_FORM_KEY = "practice-instant-form";

function curriculumTopicsFor(subjectId: string): string[] {
  const ids = new Set(curriculumIds([subjectId]));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of resources) {
    if (!ids.has(r.subject)) continue;
    for (const t of r.topics) {
      const clean = t.trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key)) {
        seen.add(key);
        out.push(clean);
      }
    }
  }
  return out;
}

export default function PracticePage() {
  const router = useRouter();
  const profile = useProfile();
  const { now } = useStudyPath();
  const due = useAll("card").filter((c) => c.due <= now).length;
  const cards = useAll("card").length;
  const attempts = useAll("attempt");
  const met = distinct(attempts).length;
  const best = new Map(useAll("best").map((b) => [b.id, b.value]));
  const missed = attempts.filter((a) => a.chosen !== a.answer && !a.fixed).length;
  const allTopics = useAll("topic");
  const topics = allTopics
    .filter((t) => t.mastery !== null)
    .sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0));

  const cardJob = useSyncExternalStore(
    backgroundJobs.subscribe,
    () => backgroundJobs.get<{ topicId: string; title: string }>("flashcards"),
    () => undefined,
  );

  const subjects = useMemo(() => offeredSubjects(profile), [profile]);
  const defaultSubject = mySubjects(profile)[0] || subjects[0]?.id || "core_maths";
  const [subjectId, setSubjectId] = useState(defaultSubject);
  const [topicInput, setTopicInput] = useState("");
  const [formLoaded, setFormLoaded] = useState(false);
  const [actionProblem, setActionProblem] = useState("");

  useEffect(() => {
    const saved = loadPageDraft<{ subjectId?: string; topicInput?: string }>(PRACTICE_FORM_KEY);
    if (saved?.subjectId) setSubjectId(saved.subjectId);
    if (typeof saved?.topicInput === "string") setTopicInput(saved.topicInput);
    setFormLoaded(true);
  }, []);

  useEffect(() => {
    if (!formLoaded) return;
    savePageDraft(PRACTICE_FORM_KEY, { subjectId, topicInput });
  }, [formLoaded, subjectId, topicInput]);

  useEffect(() => {
    if (cardJob?.status === "ready") {
      backgroundJobs.clear("flashcards");
      router.push("/app/practice/cards");
    } else if (cardJob?.status === "error" && cardJob.error) {
      setActionProblem(cardJob.error);
      backgroundJobs.clear("flashcards");
    }
  }, [cardJob, router]);

  const busyAction = cardJob?.status === "running" ? cardJob.label : "";
  const activeSubject = subjects.some((s) => s.id === subjectId) ? subjectId : defaultSubject;
  const suggestions = useMemo(() => curriculumTopicsFor(activeSubject), [activeSubject]);

  function resolveTopicTitle(): string {
    const typed = topicInput.trim();
    if (typed) return typed;
    if (suggestions[0]) return suggestions[0];
    return `${subjectById(activeSubject).name} core review`;
  }

  function findOrCreateTopic(title: string): string {
    const match = allTopics.find(
      (t) => t.subjectId === activeSubject && t.title.trim().toLowerCase() === title.trim().toLowerCase(),
    );
    if (match) return match.id;
    return addTopic({
      title,
      summary: `Instant practice on ${title} (${subjectById(activeSubject).name})`,
      subjectId: activeSubject,
    });
  }

  function launchQuestions() {
    setActionProblem("");
    const title = resolveTopicTitle();
    const id = findOrCreateTopic(title);
    vault.patch("topic", id, { stage: "check", lastStudied: Date.now() });
    router.push(`/app/learn/${id}?check=1`);
  }

  async function launchFlashcards() {
    if (busyAction) return;
    setActionProblem("");
    const title = resolveTopicTitle();
    const id = findOrCreateTopic(title);
    await backgroundJobs.startFlashcardsJob(id, title);
  }

  function launchTimedQuiz() {
    setActionProblem("");
    const title = resolveTopicTitle();
    try {
      sessionStorage.setItem(
        "educlass:custom-quiz-seed",
        JSON.stringify({
          subjectId: activeSubject,
          topic: title,
          notes: "",
        }),
      );
    } catch {}
    router.push("/app/studio/custom-quiz");
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-[34px] md:text-[44px]">Practice</h1>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          href="/app/studio/exam"
          className="press flex flex-col justify-between rounded-[28px] bg-ink p-5 text-bg"
        >
          <div className="flex items-start justify-between gap-3">
            <Trophy className="size-9 shrink-0" />
            <ArrowRight className="size-5 shrink-0 opacity-80" />
          </div>
          <div className="mt-5">
            <span className="block font-display text-[20px] leading-tight font-semibold">WASSCE &amp; BECE Simulator</span>
            <span className="mt-1 block text-[14px] opacity-80">Instant AI topic papers with A1–F9 grading</span>
          </div>
        </Link>

        <Link
          href="/app/studio/custom-quiz"
          className="press flex flex-col justify-between rounded-[28px] border border-line bg-gold-wash p-5 text-ink"
        >
          <div className="flex items-start justify-between gap-3">
            <PenLine className="size-9 shrink-0" />
            <ArrowRight className="size-5 shrink-0 text-ink-2" />
          </div>
          <div className="mt-5">
            <span className="block font-display text-[20px] leading-tight font-semibold">Custom Timed Quiz (AI Marked)</span>
            <span className="mt-1 block text-[14px] text-ink-2">Build your own timed quiz from any topic or notes</span>
          </div>
        </Link>
      </div>

      <Link
        href="/app/studio"
        className="press mt-3 flex items-center justify-between rounded-2xl bg-wash px-4 py-3 text-[15px] font-semibold hover:bg-press"
      >
        <span>Study studio · All revision tools &amp; past papers</span>
        <ArrowRight className="size-4 shrink-0 text-ink-2" />
      </Link>

      <section className="mt-6 rounded-[28px] border border-line bg-wash p-5 sm:p-6">
        <h2 className="text-[22px]">Instant AI topic practice</h2>
        <p className="mt-1 text-[15px] text-ink-2">
          Jump straight into questions, flashcards, or a timed quiz on any topic — no lesson required first.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <SelectField
            label="Subject"
            value={activeSubject}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setTopicInput("");
            }}
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </SelectField>
          <Field
            label="Topic"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            placeholder={suggestions[0] || "Type any topic"}
          />
        </div>

        {suggestions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Curriculum topic suggestions">
            {suggestions.slice(0, 6).map((t) => {
              const picked = topicInput.trim().toLowerCase() === t.toLowerCase();
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopicInput(t)}
                  className={`press rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    picked
                      ? "border-ink bg-ink text-bg"
                      : "border-line bg-bg text-ink-2 hover:border-edge hover:text-ink"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        )}

        {actionProblem && <Problem text={actionProblem} className="mt-4" />}

        {busyAction ? (
          <AIProgressBar
            className="mt-4"
            label={busyAction}
            kind="flashcards"
            startedAt={cardJob?.startedAt}
            hint="Session saver is on — your flashcards will stay saved even if you switch tabs."
          />
        ) : (
          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={launchQuestions}>Generate Questions</Button>
            <Button look="soft" className="border border-line bg-bg hover:bg-press" onClick={() => void launchFlashcards()}>
              Make Flashcards
            </Button>
            <Button look="soft" className="border border-line bg-bg hover:bg-press" onClick={launchTimedQuiz}>
              Start Timed Quiz
            </Button>
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Pile icon={Repair} n={missed} href="/app/studio/mistakes" title="Questions you missed" none="Nothing left to fix" action="Try them again" />
        <Pile icon={Cards} n={due} href="/app/practice/cards" title="Cards to go over" none="No cards due" action="Go through them" />
      </div>

      <ArenaLink />
      <ProgressCards />

      <section className="mt-12">
        <h2 className="text-[22px]">Play</h2>
        <p className="mt-1 text-ink-2">Quick games from your study history — or generate a fresh AI set on the spot.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Game
            id="swipe"
            icon={Swipe}
            name="Right or wrong"
            how={met >= ENOUGH.questions ? "Swipe the answers" : "Instant AI set ready"}
            best={best.get("swipe")}
          />
          <Game
            id="clock"
            icon={Timer}
            name="Beat the clock"
            how={met >= ENOUGH.questions ? "One minute, no stopping" : "Instant AI set ready"}
            best={best.get("clock")}
          />
          <Game
            id="match"
            icon={Puzzle}
            name="Match up"
            how={cards >= ENOUGH.pairs ? "Find the pairs" : "Instant AI cards ready"}
            best={best.get("match")}
            unit="s"
            wide
          />
        </div>
        <LiveQuizCard />
      </section>

      {topics.length > 0 && (
        <section className="mt-12">
          <h2 className="text-[22px]">Test yourself on a topic</h2>
          <p className="mt-1 text-ink-2">Weakest first. You get new questions each time.</p>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {topics.map((t) => (
              <li key={t.id}>
                <Link href={`/app/learn/${t.id}?check=1`} className="group flex items-center gap-4 py-4">
                  <SubjectIcon id={t.subjectId} className="size-7" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-semibold underline-offset-4 group-hover:underline">{t.title}</span>
                    <span className="block text-[15px] text-ink-2">
                      {subjectById(t.subjectId).name}
                      {t.lastScore && `. Last time ${t.lastScore.right} of ${t.lastScore.total}`}
                    </span>
                  </span>
                  <Meter value={t.mastery ?? 0} label={`${t.title}, how secure`} className="w-20 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Pile({ icon: Icon, n, href, title, none, action }: { icon: typeof Cards; n: number; href: string; title: string; none: string; action: string }) {
  return (
    <div className="flex flex-col items-start rounded-[28px] bg-wash p-6">
      <Icon className="mb-5 size-9" />
      <p className="font-display text-[56px] leading-none font-semibold tabular-nums">{n}</p>
      <p className="mt-2 mb-6 text-[17px]">{n ? title : none}</p>
      {n > 0 && (
        <LinkButton href={href} className="mt-auto">
          {action}
        </LinkButton>
      )}
    </div>
  );
}

function Game({
  id,
  icon: Icon,
  name,
  how,
  best,
  unit = "",
  wide,
}: {
  id: string;
  icon: typeof Cards;
  name: string;
  how: string;
  best?: number;
  unit?: string;
  wide?: boolean;
}) {
  return (
    <Link href={`/app/practice/play/${id}`} className={`press rounded-[28px] bg-wash p-5 hover:bg-press ${wide ? "max-sm:col-span-2" : ""}`}>
      <Icon className="size-9" />
      <span className="mt-6 block text-[18px] leading-tight font-semibold">{name}</span>
      <span className="mt-1 block text-[15px] text-ink-2">{best === undefined ? how : `Best ${best}${unit}`}</span>
    </Link>
  );
}

function LiveQuizCard() {
  return (
    <Link href="/app/quiz" className="press mt-5 flex items-center gap-4 rounded-[28px] bg-ink p-6 text-bg">
      <Group className="size-9 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-[20px] font-semibold">Live quiz</span>
        <span className="block text-[15px] opacity-80">Start one on any topic or join friends with a code</span>
      </span>
      <ArrowRight className="size-5 shrink-0" />
    </Link>
  );
}
