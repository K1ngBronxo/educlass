"use client";
import { ToolsButton } from "@/components/tools";

import { ArrowRight, X } from "@/components/icons";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AIProgressBar } from "@/components/ai-progress";
import { Composer, Messages } from "@/components/chat";
import { WatchLink } from "@/components/library-extra";
import { Quiz } from "@/components/quiz";
import { StudyText } from "@/components/study-text";
import { Button, IconButton, LinkButton, Problem } from "@/components/ui";
import { backgroundJobs, loadPageDraft, savePageDraft } from "@/lib/background-jobs";
import { useStudyClock, useTutor } from "@/lib/hooks";
import { afterCheck } from "@/lib/path";
import { saveProfile } from "@/lib/session";
import { lessonTranscript, makeCards, problemText, READY, reflectOn } from "@/lib/tutor";
import type { Question, Stage } from "@/lib/types";
import { newId, useAll, useOne, vault } from "@/lib/vault";

const STAGES: { id: Stage; label: string }[] = [
  { id: "talk", label: "Talk" },
  { id: "learn", label: "Learn" },
  { id: "try", label: "Try it" },
  { id: "check", label: "Check" },
];

export default function LessonPage() {
  return (
    <Suspense>
      <Lesson key={useParams<{ id: string }>().id} />
    </Suspense>
  );
}

function Lesson() {
  const { id } = useParams<{ id: string }>();
  const quick = useSearchParams().get("check") === "1";
  const router = useRouter();
  const topic = useOne("topic", id);
  const [finished, setFinished] = useState<{ questions: Question[]; answers: number[] } | null>(null);
  useStudyClock();

  // Opening a topic that is not under way starts a fresh lesson.
  const stage = topic?.stage ?? null;
  const missing = !topic;
  useEffect(() => {
    if (missing || stage || finished) return;
    if (!quick) vault.put("lesson", id, { title: "", messages: [], createdAt: Date.now() });
    vault.patch("topic", id, { stage: quick ? "check" : "talk", lastStudied: Date.now() });
  }, [missing, stage, finished, quick, id]);

  if (!topic) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <h1 className="text-[28px]">This topic is no longer here</h1>
          <p className="mt-2 mb-5 text-ink-2">Its notes may have been removed.</p>
          <LinkButton href="/app">Back to today</LinkButton>
        </div>
      </div>
    );
  }

  const at = finished ? STAGES.length : STAGES.findIndex((s) => s.id === stage);
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 bg-bg">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-3 pt-2">
          <IconButton label="Leave lesson. Your place is saved" onClick={() => router.push("/app")}>
            <X className="size-6" />
          </IconButton>
          <h1 className="min-w-0 flex-1 truncate text-[18px]">{topic.title}</h1>
          <ToolsButton />
        </div>
        {!quick && (
          <ol className="mx-auto grid max-w-2xl grid-cols-4 gap-1.5 px-5 pt-1 pb-3">
            {STAGES.map((s, i) => (
              <li key={s.id} aria-current={i === at ? "step" : undefined}>
                <span className={`block h-1 rounded-full transition-colors duration-300 ${i <= at ? "bg-ink" : "bg-press"}`} />
                <span className={`mt-1.5 block truncate text-[13px] ${i === at ? "font-semibold" : "text-ink-3"}`}>{s.label}</span>
              </li>
            ))}
          </ol>
        )}
      </header>
      <main className="mx-auto max-w-2xl px-5 pt-5">
        {finished ? (
          <Result
            topicId={id}
            {...finished}
            onAgain={() => {
              vault.put("lesson", id, { title: "", messages: [], createdAt: Date.now() });
              vault.patch("topic", id, { stage: "talk" });
              setFinished(null);
              if (quick) router.replace(`/app/learn/${id}`);
            }}
          />
        ) : stage === "check" ? (
          <CheckStage topicId={id} quick={quick} onDone={(questions, answers) => setFinished({ questions, answers })} />
        ) : (
          stage && <TalkStage key={stage} topicId={id} stage={stage} />
        )}
      </main>
    </div>
  );
}

function TalkStage({ topicId, stage }: { topicId: string; stage: Exclude<Stage, "check"> }) {
  const { messages, live, busy, problem, send, run } = useTutor("lesson", topicId, { topicId, stage });
  const mine = messages.filter((m) => m.stage === stage);
  const opened = mine.length > 0;
  const replied = mine.some((m) => m.role === "student");
  const ready = mine.some((m) => m.role === "tutor" && m.text.includes(READY));

  // The tutor speaks first in every stage.
  useEffect(() => {
    if (!opened) void run();
  }, [opened, run]);

  const next = STAGES[STAGES.findIndex((s) => s.id === stage) + 1];
  const action = { learn: "Start learning", try: "Try a problem", check: "Check what I know" }[next.id as "learn" | "try" | "check"];
  const advance = () => {
    window.scrollTo({ top: 0 });
    vault.patch("topic", topicId, { stage: next.id, lastStudied: Date.now() });
  };

  return (
    <>
      <div className="pb-52">
        {/* Each stage opens on a clean page. Earlier stages are still remembered by the tutor. */}
        <Messages messages={mine} live={live} busy={busy} problem={problem} onRetry={() => void run()} />
        {ready && !busy && (
          <Button size="lg" className="mt-8" onClick={advance}>
            {action} <ArrowRight className="size-5" />
          </Button>
        )}
      </div>
      <div className="safe-bottom fixed inset-x-0 bottom-0 bg-bg px-4 pt-2">
        <div className="mx-auto max-w-2xl">
          {!ready && replied && !busy && (
            <div className="mb-1 text-center">
              <button type="button" onClick={advance} className="press min-h-11 px-3 text-[15px] text-ink-2 underline underline-offset-4 hover:text-ink">
                Move on to: {next.label.toLowerCase()}
              </button>
            </div>
          )}
          {stage === "talk" && opened && !replied && !busy && (
            <Button look="soft" className="mb-2" onClick={() => send("I know nothing about this yet.")}>
              I know nothing about this yet
            </Button>
          )}
          <Composer
            onSend={send}
            busy={busy}
            placeholder={{ talk: "Say it in your own words", learn: "Answer or ask", try: "Type your working" }[stage]}
          />
        </div>
      </div>
    </>
  );
}

function CheckStage({
  topicId,
  quick,
  onDone,
}: {
  topicId: string;
  quick: boolean;
  onDone: (questions: Question[], answers: number[]) => void;
}) {
  const topic = useOne("topic", topicId);
  const draftKey = `lesson-check:${topicId}:${quick ? "q" : "f"}`;
  const [questions, setQuestions] = useState<Question[] | null>(() => {
    const saved = loadPageDraft<{ questions?: Question[] }>(draftKey);
    return saved?.questions?.length ? saved.questions : null;
  });
  const [problem, setProblem] = useState("");
  const [turn, setTurn] = useState(0);

  const bgJob = useSyncExternalStore(
    backgroundJobs.subscribe,
    () => backgroundJobs.get<Question[]>(draftKey),
    () => undefined,
  );

  useEffect(() => {
    if (questions) return;
    if (bgJob?.status === "ready" && bgJob.result?.length) {
      setQuestions(bgJob.result);
      backgroundJobs.clear(draftKey);
      return;
    }
    if (bgJob?.status === "error" && bgJob.error) {
      setProblem(bgJob.error);
      backgroundJobs.clear(draftKey);
      return;
    }
    if (bgJob?.status === "running") return;
    setProblem("");
    const lesson = quick ? "" : lessonTranscript(vault.get("lesson", topicId)?.messages ?? []);
    void backgroundJobs.startLessonCheckJob({
      topicId,
      topicTitle: topic?.title || "your topic",
      quick,
      lesson,
    });
  }, [questions, bgJob, draftKey, topicId, topic?.title, quick, turn]);

  const answered = useCallback(
    (q: Question, chosen: number) => {
      vault.put("attempt", newId(), { ...q, topicId, chosen, at: Date.now(), fixed: false });
    },
    [topicId],
  );

  if (problem)
    return (
      <Problem
        text={problem}
        onRetry={() => {
          setProblem("");
          backgroundJobs.clear(draftKey);
          setTurn((t) => t + 1);
        }}
        className="mt-6"
      />
    );
  if (!questions) {
    return (
      <div className="pt-10">
        <AIProgressBar
          label={quick ? "Writing practice questions" : "Writing questions from this lesson"}
          kind="questions"
          startedAt={bgJob?.startedAt}
          hint="Session saver is on — if you visit another tab while questions are being written, they will stay saved when you come back."
        />
      </div>
    );
  }
  return (
    <Quiz
      questions={questions}
      onAnswer={answered}
      onDone={(answers) => {
        savePageDraft(draftKey, null);
        backgroundJobs.clear(draftKey);
        const current = vault.get("topic", topicId);
        const right = answers.filter((a, i) => a === questions[i].answer).length;
        if (current) vault.put("topic", topicId, afterCheck(current, right, questions.length));
        onDone(questions, answers);
      }}
    />
  );
}

function Result({
  topicId,
  questions,
  answers,
  onAgain,
}: {
  topicId: string;
  questions: Question[];
  answers: number[];
  onAgain: () => void;
}) {
  const right = answers.filter((a, i) => a === questions[i].answer).length;
  const missed = questions.filter((q, i) => answers[i] !== q.answer);
  const topic = useOne("topic", topicId);
  const hasCards = useAll("card").some((c) => c.topicId === topicId);
  const [reflection, setReflection] = useState<{ wentWell: string; nextFocus: string } | null>(null);
  const [cards, setCards] = useState<"" | "busy" | "done" | "failed">("");
  const asked = useRef(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (asked.current) return;
    asked.current = true;
    const results = questions
      .map((q, i) => `${answers[i] === q.answer ? "Right" : `Wrong (chose "${q.options[answers[i]]}")`}: ${q.prompt}`)
      .join("\n");
    reflectOn(topicId, lessonTranscript(vault.get("lesson", topicId)?.messages ?? []), results)
      .then((r) => {
        setReflection(r);
        const notes = vault.get("profile", "me")?.notes ?? [];
        if (r.remember && !notes.some((n) => n.text === r.remember)) {
          saveProfile({ notes: [{ id: newId(), text: r.remember, at: Date.now() }, ...notes].slice(0, 12) });
        }
      })
      .catch(() => {}); // The score stands on its own; the reflection is extra.
  }, [topicId, questions, answers]);

  const nextDate = topic?.nextReview
    ? new Date(topic.nextReview).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })
    : "";
  const weak = right / questions.length < 0.6;

  return (
    <div className="pt-4 pb-16">
      <p className="font-display text-[88px] leading-none font-semibold tracking-tight tabular-nums">
        {right}
        <span className="text-ink-3">/{questions.length}</span>
      </p>
      <h2 className="mt-3 text-[30px]">
        {missed.length === 0 ? "You have got this" : weak ? "This one needs another go" : "Good, with a bit left to fix"}
      </h2>
      {reflection?.wentWell && <p className="mt-4 text-[18px]">{reflection.wentWell}</p>}
      {reflection?.nextFocus && <p className="mt-2 text-[18px]">{reflection.nextFocus}</p>}
      {nextDate && <p className="mt-4 text-ink-2">We will bring this back on {nextDate}.</p>}

      <div className="mt-8 flex flex-wrap gap-2">
        {weak ? (
          <>
            <Button size="lg" onClick={onAgain}>
              Go over it again
            </Button>
            <LinkButton href="/app" look="soft" size="lg">
              Later
            </LinkButton>
          </>
        ) : (
          <LinkButton href="/app" size="lg">
            Back to your path
          </LinkButton>
        )}
        {topic && <WatchLink topic={topic.title} subjectId={topic.subjectId} />}
        {!hasCards && cards !== "done" && (
          <Button
            look="soft"
            size="lg"
            disabled={cards === "busy"}
            onClick={() => {
              setCards("busy");
              makeCards(topicId).then(
                () => setCards("done"),
                () => setCards("failed"),
              );
            }}
          >
            {cards === "busy" ? "Making cards" : "Make cards for this"}
          </Button>
        )}
      </div>
      {cards === "busy" && (
        <AIProgressBar
          className="mt-4"
          label="Making flashcards for this topic"
          kind="flashcards"
        />
      )}
      {cards === "done" && <p className="mt-3 text-ink-2">Your cards are ready in Practice.</p>}
      {cards === "failed" && <p className="mt-3 text-ink-2">The cards did not come through. Try again in a moment.</p>}

      {missed.length > 0 && (
        <section className="mt-12">
          <h3 className="text-[22px]">What to look at again</h3>
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {missed.map((q, i) => (
              <li key={i} className="py-5">
                <StudyText text={q.prompt} className="text-[17px] font-medium" />
                <StudyText text={`Answer: ${q.options[q.answer]}`} className="mt-2 text-yes" />
                <StudyText text={q.explanation} className="mt-1 text-ink-2" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
