"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AddNotes } from "@/components/add-notes";
import { SubjectPicker } from "@/components/subject-picker";
import { Button, Choice, Field, IconButton, Mark, Meter, Problem, TextArea, Thinking } from "@/components/ui";
import { daysToExam } from "@/lib/path";
import { saveProfile, useProfile, useSession } from "@/lib/session";
import { FORMS, PROGRAMMES, subjectById } from "@/lib/subjects";
import { problemText, startPath } from "@/lib/tutor";
import type { Feeling } from "@/lib/types";
import { useAll } from "@/lib/vault";

const FEELINGS: { id: Feeling; label: string }[] = [
  { id: "hard", label: "Hard" },
  { id: "okay", label: "Okay" },
  { id: "good", label: "Good" },
];
const LAST = 7;

export default function OnboardingPage() {
  const router = useRouter();
  const { ready, session, offline } = useSession();
  const profile = useProfile();
  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/auth");
    else if (profile.onboarded) router.replace("/app");
  }, [ready, session, profile.onboarded, router]);

  if (!ready || !session || profile.onboarded || offline) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Mark className="size-9 animate-pulse" />
      </div>
    );
  }
  return <Questions firstName={session.name.split(" ")[0] ?? ""} />;
}

function Questions({ firstName }: { firstName: string }) {
  const router = useRouter();
  const p = useProfile();
  const materials = useAll("material");
  const [step, setStep] = useState(0);
  const [back, setBack] = useState(false);
  const [name, setName] = useState(p.name || firstName);
  const [struggles, setStruggles] = useState(p.struggles);
  const [exam, setExam] = useState(() => p.examDate || sessionStorage.getItem("educlass:exam") || "");
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const go = (to: number) => {
    moved.current = true;
    setBack(to < step);
    setStep(to);
    window.scrollTo({ top: 0 });
  };
  const next = () => go(step + 1);

  // Screen readers hear each new question; the first screen keeps its own focus.
  useEffect(() => {
    if (moved.current) title.current?.focus({ preventScroll: true });
  }, [step]);

  const hard = p.subjects.filter((s) => p.feelings[s] === "hard").map((s) => subjectById(s).name);
  const days = daysToExam({ examDate: exam });

  const heading = (text: string, sub?: string) => (
    <div className="mb-8">
      <h1 ref={title} tabIndex={-1} className="text-[36px] focus:outline-none md:text-[52px]">
        {text}
      </h1>
      {sub && <p className="mt-3 max-w-[48ch] text-[18px] text-ink-2">{sub}</p>}
    </div>
  );
  const cta = (label: string, disabled = false) => (
    <Button type="submit" size="lg" disabled={disabled} className="mt-9">
      {label}
    </Button>
  );

  const screens: { body: React.ReactNode; submit?: () => void }[] = [
    {
      submit: () => {
        saveProfile({ name: name.trim() });
        next();
      },
      body: (
        <>
          {heading("What should we call you?")}
          <Field label="Your first name" hideLabel placeholder="Your first name" autoComplete="given-name" autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          {cta("Continue", !name.trim())}
        </>
      ),
    },
    {
      submit: next,
      body: (
        <>
          {heading(`Good to meet you, ${p.name}. What are you studying?`)}
          <fieldset>
            <legend className="mb-2 font-medium">Form</legend>
            <div className="flex flex-wrap gap-2">
              {FORMS.map((f) => (
                <Choice key={f} on={p.form === f} onClick={() => saveProfile({ form: f })}>
                  {f}
                </Choice>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-7">
            <legend className="mb-2 font-medium">Programme</legend>
            <div className="flex flex-wrap gap-2">
              {PROGRAMMES.map((x) => (
                <Choice key={x.name} on={p.programme === x.name} onClick={() => saveProfile({ programme: x.name })}>
                  {x.name}
                </Choice>
              ))}
            </div>
          </fieldset>
          {cta("Continue", !p.form || !p.programme)}
        </>
      ),
    },
    {
      submit: next,
      body: (
        <>
          {heading("Which subjects do you want help with?", "Pick the ones that matter most now. You can change this later.")}
          <SubjectPicker programme={p.programme} value={p.subjects} onChange={(subjects) => saveProfile({ subjects })} />
          {cta("Continue", !p.subjects.length)}
        </>
      ),
    },
    {
      submit: next,
      body: (
        <>
          {heading("How does each one feel?", "Be honest. We start with what is hard.")}
          <ul className="divide-y divide-line border-y border-line">
            {p.subjects.map((id) => (
              <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                <span className="text-[18px] font-medium">{subjectById(id).name}</span>
                <span className="flex gap-1.5" role="group" aria-label={`${subjectById(id).name} feels`}>
                  {FEELINGS.map((f) => (
                    <Choice key={f.id} className="min-w-18" on={p.feelings[id] === f.id} onClick={() => saveProfile({ feelings: { ...p.feelings, [id]: f.id } })}>
                      {f.label}
                    </Choice>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          {cta("Continue", p.subjects.some((s) => !p.feelings[s]))}
        </>
      ),
    },
    {
      submit: () => {
        saveProfile({ struggles: struggles.trim() });
        next();
      },
      body: (
        <>
          {heading(
            hard.length ? `What is hard about ${hard.slice(0, 2).join(" and ")}?` : "What would you like to get better at?",
            "Say it the way you would tell a friend. Name a topic if you can.",
          )}
          <TextArea
            label="What you find hard"
            hideLabel
            maxLength={800}
            placeholder="I get lost when the question is in words..."
            value={struggles}
            onChange={(e) => setStruggles(e.target.value)}
          />
          {cta(struggles.trim() ? "Continue" : "I am not sure yet")}
        </>
      ),
    },
    {
      submit: () => {
        saveProfile({ examDate: exam });
        next();
      },
      body: (
        <>
          {heading("When is your exam?", "Use your first paper, or your best guess.")}
          <Field label="Exam date" hideLabel type="date" value={exam} onChange={(e) => setExam(e.target.value)} />
          {days !== null && (
            <p className="mt-4 text-[18px]">
              <span className="font-semibold">{days} days</span> from today.
            </p>
          )}
          <fieldset className="mt-8">
            <legend className="mb-2 font-medium">Minutes you can study most days</legend>
            <div className="grid max-w-md grid-cols-4 gap-2">
              {[15, 30, 45, 60].map((m) => (
                <Choice key={m} on={p.minutesPerDay === m} onClick={() => saveProfile({ minutesPerDay: m })}>
                  {m}
                </Choice>
              ))}
            </div>
          </fieldset>
          {cta(exam ? "Continue" : "I do not know the date yet")}
        </>
      ),
    },
    {
      body: (
        <>
          {heading("Bring your notes", "Your tutor teaches from what your own teacher gave you. You can also do this later.")}
          {materials.length > 0 && (
            <ul className="mb-5 divide-y divide-line border-y border-line">
              {materials.map((m) => (
                <li key={m.id} className="flex justify-between gap-4 py-3">
                  <span className="min-w-0 truncate font-medium">{m.title}</span>
                  <span className="shrink-0 text-ink-2">Added</span>
                </li>
              ))}
            </ul>
          )}
          <AddNotes key={materials.length} subjects={p.subjects} onAdded={() => {}} />
          <Button size="lg" look={materials.length ? "solid" : "soft"} className="mt-8" onClick={next}>
            {materials.length ? "Build my path" : "I will add notes later"}
          </Button>
        </>
      ),
    },
    { body: <Building onDone={() => router.replace("/app")} /> },
  ];

  const screen = screens[step];
  const Panel = screen.submit ? motion.form : motion.div; // The notes screen holds a form of its own.
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="mx-auto flex h-16 max-w-2xl items-center gap-3 px-5">
        {step > 0 && step < LAST ? (
          <IconButton label="Back" className="-ml-3" onClick={() => go(step - 1)}>
            <ArrowLeft className="size-5" />
          </IconButton>
        ) : (
          <Mark className="size-7" />
        )}
        <Meter value={step / LAST} label="Setup progress" className="flex-1" />
      </header>
      <main className="mx-auto max-w-2xl px-5 pt-8 pb-24 md:pt-[9vh]">
        <AnimatePresence mode="wait" initial={false} custom={back}>
          <Panel
            key={step}
            initial={{ opacity: 0, x: back ? -36 : 36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: back ? 36 : -36 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={(e: React.FormEvent) => {
              e.preventDefault();
              screen.submit?.();
            }}
          >
            {screen.body}
          </Panel>
        </AnimatePresence>
      </main>
    </div>
  );
}

function Building({ onDone }: { onDone: () => void }) {
  const [problem, setProblem] = useState("");
  const [turn, setTurn] = useState(0);
  const started = useRef(-1);
  const p = useProfile();

  const finish = () => {
    saveProfile({ onboarded: true });
    onDone();
  };
  const done = useRef(finish);
  done.current = finish;

  useEffect(() => {
    if (started.current === turn) return;
    started.current = turn;
    setProblem("");
    startPath().then(
      () => done.current(),
      (err) => setProblem(problemText(err)),
    );
  }, [turn]);

  return (
    <div>
      <h1 className="text-[36px] md:text-[52px]">Building your path, {p.name}</h1>
      <p className="mt-3 mb-8 max-w-[48ch] text-[18px] text-ink-2">
        We are choosing where to start from your subjects and what you told us.
      </p>
      {problem ? (
        <>
          <Problem text={problem} onRetry={() => setTurn((t) => t + 1)} />
          <Button look="soft" size="lg" className="mt-5" onClick={finish}>
            Go in and do this later
          </Button>
        </>
      ) : (
        <Thinking label="This takes a few seconds" />
      )}
    </div>
  );
}
