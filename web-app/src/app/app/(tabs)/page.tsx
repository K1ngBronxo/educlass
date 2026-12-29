"use client";
import {Username} from "@/components/connect";
import { Card } from "@/components/shadcn/card";
import { Progress } from "@/components/shadcn/progress";
import { TrialCard } from "@/components/trial-card";

import { motion } from "framer-motion";
import { ArrowRight, Flame, Repair, SubjectIcon } from "@/components/icons";
import Link from "next/link";
import { useState } from "react";
import { Headlines } from "@/components/headlines";
import { Button, LinkButton, Problem, Thinking } from "@/components/ui";
import { useStudyPath } from "@/lib/hooks";
import { DAY, dayKey, daysToExam, Step } from "@/lib/path";
import { TIMES } from "@/lib/about";
import { useProfile } from "@/lib/session";
import { subjectById } from "@/lib/subjects";
import { problemText, startPath } from "@/lib/tutor";

const ACTION = { continue: "Carry on", review: "Quick check", repair: "Go over it", new: "Start lesson" };
const linkFor = (s: Step) => `/app/learn/${s.topicId}${s.kind === "review" ? "?check=1" : ""}`;

export default function TodayPage() {
  const profile = useProfile();
  const { today, later, path, minutesToday, streak, byDay, now } = useStudyPath();
  const exam = daysToExam(profile, now);
  const [next, ...rest] = today.length ? today : later;
  const doneForToday = path.length > 0 && today.length === 0;
  const after = today.length ? later : later.slice(1);

  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_260px] md:gap-16">
      <div className="min-w-0">
        {profile.role === "teacher" && (
          <Link href="/app/together" className="press mb-6 flex items-center gap-4 rounded-3xl border border-line bg-linear-to-br from-gold-wash to-wash p-5">
            <span className="flex-1">
              <strong className="block font-display text-xl">My classrooms</strong>
              Create a class, share an invite code or manage your students.
            </span>
            <ArrowRight className="size-6" />
          </Link>
        )}
        <TrialCard home /><Username compact/>
        <Link className="press mb-5 flex items-center justify-between rounded-3xl bg-wash p-4" href="/app/studio"><span><strong className="block text-xl">Study studio</strong><span className="text-sm text-ink-2">Coach, exams, scans and more</span></span><ArrowRight className="size-5"/></Link>
        <p className="text-[16px] text-ink-2">
          {new Date(now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        </p>
        {next ? (
          <>
            <h1 className="mt-1 text-[34px] md:text-[44px]">
              {doneForToday ? `That is today done, ${profile.name}` : `Next up, ${profile.name}`}
            </h1>
            <NextCard step={next} optional={doneForToday} />
            {rest.length > 0 && <Steps title="Then today" steps={rest} />}
            {after.length > 0 && <Steps title="Coming up" steps={after} quiet />}
          </>
        ) : (
          <NothingYet name={profile.name} hasTopics={path.length > 0} />
        )}
      </div>

      <aside className="flex min-w-0 flex-col gap-6">
        {exam !== null && (
          <div className="rounded-3xl bg-gold-wash p-5">
            <p className="font-display text-[34px] leading-none font-semibold md:text-[56px]">{exam}</p>
            <p className="mt-1 text-[15px] text-ink-2">{exam === 1 ? "day" : "days"} to your exam</p>
            {profile.goal && <p className="text-[15px] text-ink-2">Aiming for {profile.goal}</p>}
          </div>
        )}
        <Week
          byDay={byDay}
          now={now}
          goal={profile.minutesPerDay}
          minutesToday={minutesToday}
          streak={streak}
          time={TIMES.find((t) => t.id === profile.studyTime)?.hours}
        />
        <Headlines />
      </aside>
    </div>
  );
}

function NextCard({ step, optional }: { step: Step; optional: boolean }) {
  return (
    <motion.section
      key={step.topicId}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6 rounded-[32px] bg-ink p-7 text-bg md:p-10"
    >
      <p className="flex items-center gap-2.5 text-[16px]">
        <SubjectIcon id={step.subjectId} className="size-7" />
        {subjectById(step.subjectId).name}, about {step.minutes} minutes
      </p>
      <h2 className="mt-2 text-[32px] md:text-[44px]">{step.title}</h2>
      <p className="mt-3 max-w-[44ch] text-[17px] opacity-80">
        {optional ? `If you want to keep going. ${step.reason}` : step.reason}
      </p>
      <Link
        href={linkFor(step)}
        className="press mt-8 inline-flex min-h-14 items-center gap-2 rounded-full bg-bg px-7 text-[17px] font-semibold text-ink focus-visible:outline-bg"
      >
        {ACTION[step.kind]} <ArrowRight className="size-5" />
      </Link>
    </motion.section>
  );
}

function Steps({ title, steps, quiet }: { title: string; steps: Step[]; quiet?: boolean }) {
  const [all, setAll] = useState(false);
  const shown = all ? steps : steps.slice(0, 5);
  return (
    <section className="mt-11">
      <h2 className="text-[22px]">{title}</h2>
      <ol className="mt-4">
        {shown.map((s, i) => (
          <li key={s.topicId} className="relative">
            {i < shown.length - 1 && (
              <span aria-hidden="true" className="absolute top-14 -bottom-2 left-[21px] w-0.5 bg-line" />
            )}
            <Link href={linkFor(s)} className="group flex gap-4 py-3">
              <span
                aria-hidden="true"
                className={`grid size-11 shrink-0 place-items-center rounded-2xl transition-colors duration-200 group-hover:bg-gold-wash ${quiet ? "bg-wash" : "bg-gold-wash"}`}
              >
                {s.kind === "repair" ? (
                  <Repair className="size-6" />
                ) : (
                  <SubjectIcon id={s.subjectId} className={`size-6 ${quiet ? "duo-off" : ""}`} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[18px] font-semibold underline-offset-4 group-hover:underline">
                  {s.title}
                </span>
                <span className="block text-[15px] text-ink-2">
                  {subjectById(s.subjectId).name}. {s.reason}
                </span>
              </span>
              <span className="mt-0.5 shrink-0 text-[15px] text-ink-3 tabular-nums">{s.minutes} min</span>
            </Link>
          </li>
        ))}
      </ol>
      {steps.length > 5 && (
        <Button look="plain" className="mt-1 -ml-5" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${steps.length}`}
        </Button>
      )}
    </section>
  );
}

function Week({
  byDay,
  now,
  goal,
  minutesToday,
  streak,
  time,
}: {
  byDay: Record<string, { seconds: number }>;
  now: number;
  goal: number;
  minutesToday: number;
  streak: number;
  time?: string;
}) {
  const [selected, setSelected] = useState<string>();
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setTime(monday.getTime() - ((monday.getDay() + 6) % 7) * DAY);
  const days = [..."MTWTFSS"].map((letter, i) => {
    const date = new Date(monday.getTime() + i * DAY);
    const key = dayKey(date);
    const minutes = Math.floor((byDay[key]?.seconds ?? 0) / 60);
    return {
      letter,
      key,
      minutes,
      name: date.toLocaleDateString("en-GB", { weekday: "long" }),
      today: key === dayKey(now),
    };
  });
  const focus = days.find((d) => d.key === selected) ?? days.find((d) => d.today)!;
  const peak = Math.max(goal, 1, ...days.map((d) => d.minutes));
  return (
    <Card className="min-w-0 gap-4 rounded-3xl border-line p-5">
      <h2 className="text-xl">This week</h2>
      <p aria-live="polite" className="text-sm text-ink-2">
        {focus.name} · <strong className="text-ink">{focus.minutes} min</strong>
      </p>
      <div role="group" className="grid grid-cols-7" aria-label="Daily study minutes">
        {days.map((d) => (
          <button
            type="button"
            key={d.key}
            onClick={() => setSelected(d.key)}
            aria-pressed={focus.key === d.key}
            aria-label={d.name + ", " + d.minutes + " minutes"}
            className="group grid justify-items-center gap-2 rounded-xl py-1 hover:bg-wash"
          >
            <span className="relative h-24 w-4 overflow-hidden rounded-full bg-wash group-hover:bg-press">
              <span
                className="absolute inset-x-0 bottom-0 rounded-full bg-gold"
                style={{ height: (100 * d.minutes) / peak + "%" }}
              />
            </span>
            <span
              className={`grid size-6 place-items-center rounded-full text-xs font-semibold ${focus.key === d.key ? "bg-ink text-bg" : "text-ink-2"}`}
            >
              {d.letter}
            </span>
          </button>
        ))}
      </div>
      <div className="grid gap-2 border-t border-line pt-4 text-sm">
        <p className="flex justify-between">
          Today{" "}
          <strong>
            {minutesToday} / {goal} min
          </strong>
        </p>
        <Progress aria-label="Daily study goal" value={Math.min(100, (100 * minutesToday) / Math.max(goal, 1))} />
        {streak > 1 && (
          <p className="flex items-center gap-1">
            <Flame className="size-5" /> {streak} days in a row
          </p>
        )}
        {time && <p className="text-ink-2">Best time, {time}</p>}
      </div>
    </Card>
  );
}

function NothingYet({ name, hasTopics }: { name: string; hasTopics: boolean }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function build() {
    setBusy(true);
    setProblem("");
    try {
      await startPath();
    } catch (err) {
      setProblem(problemText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="max-w-xl">
      <h1 className="mt-1 text-[34px] md:text-[44px]">
        {hasTopics ? `You are up to date, ${name}` : `Let us build your path, ${name}`}
      </h1>
      <p className="mt-3 text-[18px] text-ink-2">
        {hasTopics
          ? "Nothing is due today. Add more notes to keep moving, or ask your tutor about anything."
          : "Add the notes you are studying from, or start from what you told us you find hard."}
      </p>
      {busy ? (
        <div className="mt-8">
          <Thinking label="Choosing where to start" />
        </div>
      ) : (
        <div className="mt-7 flex flex-wrap gap-2">
          <LinkButton href="/app/library?add=1" size="lg">
            Add your notes
          </LinkButton>
          <Button look="soft" size="lg" onClick={() => void build()}>
            {hasTopics ? "Suggest more topics" : "Start from what I said"}
          </Button>
        </div>
      )}
      {problem && <Problem text={problem} onRetry={() => void build()} className="mt-6" />}
    </div>
  );
}
