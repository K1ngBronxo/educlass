"use client";
import {Username} from "@/components/connect";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Calendar, FileText, MessageCircle, MoreHorizontal, ROLE_ICONS, School as SchoolIcon, SubjectIcon, Users, Volume2, VolumeX } from "@/components/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccountForm } from "@/components/account-form";
import { AddNotes } from "@/components/add-notes";
import { DateSheet, daysAway } from "@/components/date-picker";
import { AgeDial } from "@/components/onboarding/age-dial";
import { MinuteDial, SlideToCommit } from "@/components/onboarding/commit";
import { MoodPage, TutorPage } from "@/components/onboarding/people";
import { PlanSheet, planLines } from "@/components/onboarding/plan-sheet";
import { SchoolSearch } from "@/components/onboarding/school-search";
import { SunSwitch } from "@/components/theme-switch";
import { SunArc } from "@/components/onboarding/sun-arc";
import { SubjectPicker } from "@/components/subject-picker";
import { Button, Choice, IconButton, Mark, Meter, Problem, Sheet, TextArea, Thinking, Wordmark } from "@/components/ui";
import { TrialCard } from "@/components/trial-card";
import { LOGOS } from "@/data/logos";
import { GRADES, gradeById, MINUTES, NEEDS, ROLES, STYLES, stressLevel, stressWord, studyTime, suggestMinutes, TIMES, WORRIES } from "@/lib/about";
import { DAY, dayKey, daysToExam } from "@/lib/path";
import { saveProfile, useProfile, useSession } from "@/lib/session";
import { setSound, tap, tick, useSound } from "@/lib/sound";
import { CORE, kindOf, KINDS, SCHOOL_KINDS, type SchoolKind, subjectById } from "@/lib/subjects";
import { problemText, startPath } from "@/lib/tutor";
import type { Feeling, Need, Profile } from "@/lib/types";
import { useAll } from "@/lib/vault";

const FEELINGS: { id: Feeling; label: string }[] = [
  { id: "hard", label: "Hard" },
  { id: "okay", label: "Okay" },
  { id: "good", label: "Good" },
];

const HEARD: { id: string; label: string; icon?: typeof Users }[] = [
  { id: "tiktok", label: "TikTok" },
  { id: "instagram", label: "Instagram" },
  { id: "youtube", label: "YouTube" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "facebook", label: "Facebook" },
  { id: "snapchat", label: "Snapchat" },
  { id: "x", label: "X" },
  { id: "google", label: "Google" },
  { id: "friend", label: "A friend", icon: Users },
  { id: "school", label: "My school", icon: SchoolIcon },
  { id: "other", label: "Somewhere else", icon: MoreHorizontal },
];

/** The steps, in chapters. Each chapter is one bar at the top. */
const CHAPTERS = [
  ["role", "heard", "name", "age", "hello"],
  ["need", "school", "class", "subjects", "feelings"],
  ["exam", "stress", "worry", "promise", "hard", "goal", "minutes", "pace"],
  ["when", "style", "look", "notes", "build", "ready"],
];
const NOT_FOR_TEACHERS = ["age", "need", "class", "feelings", "exam", "stress", "worry", "promise", "hard", "goal", "minutes", "pace", "when"];
const stepsFor = (role: Profile["role"]) => CHAPTERS.map((c) => (role === "teacher" ? c.filter((s) => !NOT_FOR_TEACHERS.includes(s)) : c)).filter((c) => c.length);

export default function OnboardingPage() {
  const router = useRouter();
  const { ready, session, offline, refresh, bridge, trialExempt, trialStatus } = useSession();
  const { onboarded } = useProfile();
  const [failed, setFailed] = useState("");
  const [inside, setInside] = useState(false);
  const starting = useRef(false);

  // Nobody signs up first. A quiet guest session lets answers and notes save from the first tap.
  const start = useCallback(async () => {
    if (starting.current) return;
    starting.current = true;
    setFailed("");
    try {
      const res = await fetch("/api/auth/guest", { method: "POST" });
      if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error);
      await refresh();
    } catch (err) {
      setFailed((err instanceof TypeError ? "" : (err as Error).message) || "We could not start. Check your connection and try again.");
    } finally {
      starting.current = false;
    }
  }, [refresh]);

  useEffect(() => {
    if (!ready || inside) return;
    if (!session) {
      if (!offline) void start();
    } else if (onboarded) router.replace("/app");
    else setInside(true);
  }, [ready, session, offline, onboarded, inside, router, start]);

  if (!inside) {
    const problem = failed || (offline ? "We could not reach EduClass. Check your connection." : "");
    return (
      <div className="grid min-h-dvh place-items-center p-5">
        {problem ? <Problem text={problem} onRetry={() => void (offline ? refresh() : start())} className="max-w-md" /> : <Mark className="size-9 animate-pulse" />}
      </div>
    );
  }
  if (bridge && !trialExempt && session?.provider === "google" && trialStatus === "new") {
    return (
      <div className="flex min-h-dvh flex-col">
        <header className="mx-auto flex h-16 w-full max-w-5xl items-center px-5 md:px-8">
          <Wordmark />
        </header>
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 pb-16">
          <TrialCard forced />
        </main>
      </div>
    );
  }
  return <Steps />;
}

function Steps() {
  const router = useRouter();
  const p = useProfile();
  const { session, google, accounts } = useSession();
  const materials = useAll("material");
  const topics = useAll("topic");
  const chapters = stepsFor(p.role);
  const flat = chapters.flat();

  // A refresh lands on the same question, as long as the answers before it are there.
  const [step, setStep] = useState(() => {
    const asked = new URLSearchParams(location.search).get("step") ?? "";
    return p.name && flat.includes(asked) && asked !== "build" ? asked : "role";
  });
  const [back, setBack] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(p.name || session?.name.split(" ")[0] || "");
  const [struggles, setStruggles] = useState(p.struggles);
  const [exam, setExam] = useState(() => p.examDate || sessionStorage.getItem("educlass:exam") || "");
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<SchoolKind | null>(null);
  const kind = picked ?? kindOf(p);
  const areas = [...new Set(SCHOOL_KINDS[kind].programmes.map((x) => x.area))];
  const [adding, setAdding] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);

  const at = flat.indexOf(step);
  const show = useCallback((to: string, isBack: boolean) => {
    clearTimeout(waiting.current);
    moved.current = true;
    setBack(isBack);
    setStep(to);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  const next = () => {
    const to = flat[at + 1];
    if (!to) return;
    history.pushState(null, "", `?step=${to}`);
    show(to, false);
  };
  /** Shows the tap landing before moving on. */
  const choose = (change: Partial<Profile>) => {
    tap();
    saveProfile(change);
    clearTimeout(waiting.current);
    waiting.current = setTimeout(() => nextRef.current(), 260);
  };
  const nextRef = useRef(next);
  nextRef.current = next;
  const flatRef = useRef(flat);
  flatRef.current = flat;
  const stepRef = useRef(step);
  stepRef.current = step;

  // The phone's own back button goes back one question, not out of the app.
  useEffect(() => {
    history.replaceState(null, "", `?step=${stepRef.current}`);
    const onPop = () => {
      const asked = new URLSearchParams(location.search).get("step") ?? "role";
      const all = flatRef.current;
      if (!all.includes(asked)) return;
      // Building runs once. Going back past it returns to the notes.
      show(asked === "build" ? "notes" : asked, all.indexOf(asked) < all.indexOf(stepRef.current));
    };
    addEventListener("popstate", onPop);
    return () => {
      removeEventListener("popstate", onPop);
      clearTimeout(waiting.current);
    };
  }, [show]);

  useEffect(() => {
    if (moved.current) title.current?.focus({ preventScroll: true });
  }, [step]);

  const parent = p.role === "parent";
  const teacher = p.role === "teacher";
  /** A parent answers for their child, so the questions change with them. */
  const say = (mine: string, theirs: string) => (parent ? theirs : mine);
  const days = daysToExam({ examDate: exam });
  const reached = (s: string) => !flat.includes(s) || at >= flat.indexOf(s);
  const lines = planLines(p, reached);
  const guest = session?.provider === "guest";

  const enterApp = () => {
    saveProfile({ onboarded: true });
    router.replace("/app");
  };

  const heading = (text: string, sub?: string) => (
    <div className="mb-7 md:mb-9">
      <h1 ref={title} tabIndex={-1} className="text-[34px] focus:outline-none md:text-[50px]">
        {text}
      </h1>
      {sub && <p className="mt-3 max-w-[46ch] text-[17px] text-ink-2 md:text-[18px]">{sub}</p>}
    </div>
  );
  const foot = (children: React.ReactNode) => (
    <div className="safe-bottom sticky bottom-0 z-10 -mx-5 mt-auto grid gap-1 bg-bg px-5 pt-4 md:static md:mx-0 md:mt-10 md:justify-items-start md:px-0">{children}</div>
  );
  const cta = (label = "Continue", disabled = false, skip?: { label: string; go: () => void }) =>
    foot(
      <>
        <Button type="submit" size="lg" disabled={disabled} className="w-full md:w-auto md:min-w-52">
          {label}
        </Button>
        {skip && (
          <Button look="plain" onClick={skip.go} className="md:-ml-5">
            {skip.label}
          </Button>
        )}
      </>,
    );
  const card = (on: boolean) =>
    `press flex w-full items-center gap-4 rounded-3xl border px-5 py-4 text-left ${on ? "border-ink bg-ink text-bg" : "border-edge hover:bg-wash"}`;

  const quick = [
    ...(p.need === "wassce"
      ? [
          { label: "In 1 month", add: 30 },
          { label: "In 3 months", add: 91 },
          { label: "In 6 months", add: 182 },
        ]
      : [
          { label: "Tomorrow", add: 1 },
          { label: "In 3 days", add: 3 },
          { label: "In 1 week", add: 7 },
          { label: "In 2 weeks", add: 14 },
        ]),
  ].map((q) => ({ ...q, date: dayKey(Date.now() + q.add * DAY) }));
  const custom = exam !== "" && !quick.some((q) => q.date === exam);
  const suggested = suggestMinutes(daysToExam(p));
  const profileDays = daysToExam(p);
  const worry = WORRIES.find((w) => w.id === p.worry);
  const time = TIMES.find((t) => t.id === p.studyTime) ?? TIMES[3];
  const goal = p.goal || "B3";
  const stress = p.stress ?? 50;

  const screens: Record<string, { body: React.ReactNode; submit?: () => void }> = {
    role: {
      body: (
        <>
          {heading("First, who are you?", "We will make a study plan together. It takes about three minutes.")}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {ROLES.map((r) => {
              const Picture = ROLE_ICONS[r.id];
              return (
                <button key={r.id} type="button" onClick={() => choose({ role: r.id })} className={`${card(moved.current && p.role === r.id)} min-h-21`}>
                  <Picture className="size-10 shrink-0" />
                  <span>
                    <span className="block font-display text-[21px] font-semibold">{r.label}</span>
                    <span className="block text-[15px] opacity-70">{r.note}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-6 text-[15px] text-ink-2">
            Been here before?{" "}
            <Link href="/auth" className="font-semibold text-ink underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </>
      ),
    },
    heard: {
      body: (
        <>
          {heading("Where did you hear about us?")}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {HEARD.map((h) => {
              const Icon = h.icon;
              return (
                <button key={h.id} type="button" aria-pressed={p.heardFrom === h.id} onClick={() => choose({ heardFrom: h.id })} className={`${card(p.heardFrom === h.id)} min-h-17 gap-3 px-4`}>
                  {Icon ? (
                    <Icon className="size-6 shrink-0" />
                  ) : (
                    <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="currentColor" aria-hidden="true">
                      <path d={LOGOS[h.id as keyof typeof LOGOS]} />
                    </svg>
                  )}
                  <span className="min-w-0 text-[16px] leading-tight font-semibold">{h.label}</span>
                </button>
              );
            })}
          </div>
          {foot(
            <Button look="plain" onClick={next} className="md:-ml-5">
              Skip
            </Button>,
          )}
        </>
      ),
    },
    name: {
      submit: () => {
        saveProfile({ name: name.trim() });
        next();
      },
      body: (
        <>
          {heading(say("What should we call you?", "What is your child's name?"))}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            maxLength={40}
            autoComplete={parent ? "off" : "given-name"}
            autoCapitalize="words"
            enterKeyHint="next"
            aria-label="First name"
            placeholder="First name"
            className="w-full border-b-2 border-edge bg-transparent pb-3 font-display text-[44px] font-semibold tracking-[-0.03em] placeholder:text-ink-3/50 focus:border-ink focus:outline-none md:text-[68px]"
          />
          <Username name={name} compact/>{cta("Continue", !name.trim())}
        </>
      ),
    },
    age: {
      submit: () => {
        saveProfile({ age: p.age ?? 16 });
        next();
      },
      body: (
        <>
          {heading(say(`How old are you, ${p.name}?`, `How old is ${p.name}?`), "Turn the wheel. Your tutor uses this to pick the right words.")}
          <AgeDial value={p.age ?? 16} onChange={(age) => saveProfile({ age })} label={say("Your age", "Their age")} />
          {cta("Continue", false, {
            label: "I would rather not say",
            go: () => {
              saveProfile({ age: null });
              next();
            },
          })}
        </>
      ),
    },
    hello: {
      submit: next,
      body: (
        <>
          {heading(
            parent ? `Let us build a plan for ${p.name}.` : `Good to meet you, ${p.name}.`,
            teacher
              ? "Tell us what you teach, and your tutor will be ready to help you prepare."
              : say("This sheet is your study plan. Every answer fills in a line, and you can change any of it later.", "This sheet is the study plan. Every answer fills in a line, and you can change any of it later."),
          )}
          <div className="py-4 lg:hidden">
            <PlanSheet lines={lines.slice(0, 5)} />
          </div>
          {cta(teacher ? "Continue" : "Build the plan")}
        </>
      ),
    },
    need: {
      body: (
        <>
          {heading(say("What do you need most right now?", `What does ${p.name} need most right now?`))}
          <div className="grid gap-3">
            {NEEDS.map((n) => (
              <button key={n.id} type="button" aria-pressed={p.need === n.id} onClick={() => choose({ need: n.id })} className={`${card(p.need === n.id)} overflow-hidden py-0 pr-2`}>
                <span className="min-w-0 flex-1 py-6">
                  <span className="block font-display text-[23px] leading-tight font-semibold">{n.label}</span>
                  <span className="mt-1 block text-[15px] opacity-70">{n.note}</span>
                </span>
                <NeedArt need={n.id} />
              </button>
            ))}
          </div>
        </>
      ),
    },
    school: {
      submit: next,
      body: (
        <>
          {heading(
            teacher ? "Which school do you teach at?" : say("Which school do you go to?", `Which school does ${p.name} go to?`),
            p.school ? undefined : "Type a few letters of its name, or the town.",
          )}
          <SchoolSearch value={p.school} onPick={(school) => { tap(); saveProfile({ school }); }} />
          {cta("Continue", !p.school, p.school ? undefined : { label: p.role === "other" ? "I am not in a school" : "Add it later", go: next })}
        </>
      ),
    },
    class: {
      submit: next,
      body: (
        <>
          {heading(say("What are you studying?", `What is ${p.name} studying?`))}
          <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Type of school">
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => {
                  tap();
                  setPicked(k);
                  // The two have different forms and programmes. Core subjects are the same.
                  if (k !== kind) saveProfile({ form: "", programme: "", subjects: p.subjects.filter((id) => CORE.includes(id)) });
                }}
                className={`${card(kind === k)} flex-col items-start gap-1 px-4`}
              >
                <span className="font-display text-[19px] leading-tight font-semibold">{SCHOOL_KINDS[k].name}</span>
                <span className="text-[15px] leading-snug opacity-75">{SCHOOL_KINDS[k].note}</span>
              </button>
            ))}
          </div>
          <fieldset className="mt-7">
            <legend className="mb-2 font-medium">{kind === "institute" ? "Year" : "Form"}</legend>
            <div className="flex flex-wrap gap-2">
              {SCHOOL_KINDS[kind].forms.map((f) => (
                <Choice key={f} on={p.form === f} onClick={() => { tap(); saveProfile({ form: f }); }}>
                  {f}
                </Choice>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-7">
            <legend className="mb-2 font-medium">Programme</legend>
            {areas.map((area) => (
              <div key={area ?? "all"} role="group" aria-label={area} className="not-first-of-type:mt-5">
                {area && <p className="mb-2 text-[15px] text-ink-2">{area}</p>}
                <div className="flex flex-wrap gap-2">
                  {SCHOOL_KINDS[kind].programmes.filter((x) => x.area === area).map((x) => (
                    <Choice key={x.name} on={p.programme === x.name} onClick={() => { tap(); saveProfile({ programme: x.name }); }}>
                      {x.name}
                    </Choice>
                  ))}
                </div>
              </div>
            ))}
          </fieldset>
          {cta("Continue", !p.form || !p.programme)}
        </>
      ),
    },
    subjects: {
      submit: next,
      body: (
        <>
          {heading(
            teacher ? "What do you teach?" : say("Which subjects do you want help with?", `Which subjects does ${p.name} want help with?`),
            teacher ? undefined : "Pick the ones that matter most now.",
          )}
          <SubjectPicker programme={p.programme} value={p.subjects} onChange={(subjects) => { tap(); saveProfile({ subjects }); }} startOpen={teacher} />
          {cta(p.subjects.length > 1 ? `Continue with ${p.subjects.length}` : "Continue", !p.subjects.length)}
        </>
      ),
    },
    feelings: {
      submit: next,
      body: (
        <>
          {heading("How does each one feel?", say("Be honest. We start with what is hard.", `Your best guess is fine. ${p.name} can change it later.`))}
          <ul className="divide-y divide-line border-y border-line">
            {p.subjects.map((id) => (
              <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                <span className="flex items-center gap-3 text-[18px] font-medium">
                  <SubjectIcon id={id} />
                  {subjectById(id).name}
                </span>
                <span className="flex gap-1.5" role="group" aria-label={`${subjectById(id).name} feels`}>
                  {FEELINGS.map((f) => (
                    <Choice key={f.id} className="min-w-18" on={p.feelings[id] === f.id} onClick={() => { tap(); saveProfile({ feelings: { ...p.feelings, [id]: f.id } }); }}>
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
    exam: {
      submit: () => {
        saveProfile(exam === p.examDate ? {} : { examDate: exam, minutesPerDay: suggestMinutes(days) });
        next();
      },
      body: (
        <>
          {heading(
            p.need === "wassce" ? say("When is your first paper?", `When is ${p.name}'s first paper?`) : say("When is your next exam?", `When is ${p.name}'s next exam?`),
            p.need === "wassce" ? "Your best guess is fine until the timetable is out." : undefined,
          )}
          <div className="grid grid-cols-2 gap-2.5">
            {quick.map((q) => (
              <button key={q.label} type="button" aria-pressed={!custom && exam === q.date} onClick={() => { tap(); setPicking(false); setExam(q.date); }} className={`${card(!custom && exam === q.date)} min-h-21`}>
                <span>
                  <span className="block font-display text-[20px] font-semibold">{q.label}</span>
                  <span className="block text-[15px] opacity-70">
                    {new Date(`${q.date}T12:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
                  </span>
                </span>
              </button>
            ))}
            <button type="button" aria-pressed={custom} aria-haspopup="dialog" onClick={() => { tap(); setPicking(true); }} className={`${card(custom)} min-h-21 ${p.need === "wassce" ? "" : "col-span-2"}`}>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[20px] font-semibold">{custom && days !== null ? daysAway(days).replace(" to go", "") : "Pick a date"}</span>
                <span className="block text-[15px] opacity-70">
                  {custom ? new Date(`${exam}T12:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "Any day"}
                </span>
              </span>
              <Calendar className="size-7 shrink-0 max-[380px]:hidden" />
            </button>
          </div>
          <DateSheet open={picking} onClose={() => setPicking(false)} value={exam} onChange={setExam} title={say("When is your exam?", `When is ${p.name}'s exam?`)} />
          {cta("Continue", days === null, {
            label: "I do not know yet",
            go: () => {
              setExam("");
              setPicking(false);
              saveProfile({ examDate: "" });
              next();
            },
          })}
        </>
      ),
    },
    stress: {
      submit: () => {
        saveProfile({ stress });
        next();
      },
      body: (
        <>
          {heading(say("How do you feel about", `How does ${p.name} feel about`) + (profileDays === null ? " exams?" : " this exam?"))}
          <MoodPage value={stress} />
          <p className="mt-6 text-center font-display text-[30px] font-semibold" aria-hidden="true">
            {stressWord(stress)}
          </p>
          <p className="mt-1 min-h-12 text-center text-[17px] text-ink-2">
            {[
              "Good. We will keep it that way.",
              "A steady start. We will build on it.",
              "Most people are. It gets smaller as you practise.",
              "Thank you for saying so. We will go one step at a time.",
              "Take a breath. We will start with one small thing.",
            ][stressLevel(stress)]}
          </p>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={stress}
            aria-label={say("How you feel about the exam", "How they feel about the exam")}
            aria-valuetext={stressWord(stress)}
            onChange={(e) => {
              tick(stressLevel(+e.target.value) !== stressLevel(stress));
              saveProfile({ stress: +e.target.value });
            }}
            className="slide mt-4"
            style={{ "--at": `${stress}%` } as React.CSSProperties}
          />
          <div className="flex justify-between text-[15px] text-ink-2">
            <span>Calm</span>
            <span>Panicking</span>
          </div>
          {cta()}
        </>
      ),
    },
    worry: {
      body: (
        <>
          {heading(say("What worries you most?", `What worries ${p.name} most?`))}
          <div className="grid gap-2.5">
            {WORRIES.map((w) => (
              <button key={w.id} type="button" aria-pressed={p.worry === w.id} onClick={() => choose({ worry: w.id })} className={`${card(p.worry === w.id)} min-h-16 text-[17px] font-semibold`}>
                {w.label}
              </button>
            ))}
          </div>
          {foot(
            <Button look="plain" onClick={() => { saveProfile({ worry: "" }); next(); }} className="md:-ml-5">
              None of these
            </Button>,
          )}
        </>
      ),
    },
    promise: {
      submit: next,
      body: (
        <>
          {heading(worry ? "Here is how we help with that." : "Here is how it works.")}
          <p className="max-w-[24ch] font-display text-[25px] leading-[1.22] font-semibold md:text-[32px]">{(worry ?? WORRIES[1]).answer}</p>
          <ol className="mt-9 border-l-2 border-ink pl-6">
            {["Talk it through, so your tutor knows where to start", "Learn it in small steps", "Try a problem with hints", "Check it with a few questions"].map((t, i) => (
              <motion.li
                key={t}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + i * 0.12 }}
                className="relative py-2.5 text-[17px] before:absolute before:top-1/2 before:-left-[32px] before:size-3.5 before:-translate-y-1/2 before:rounded-full before:border-2 before:border-ink before:bg-bg"
              >
                {t}
              </motion.li>
            ))}
          </ol>
          {cta()}
        </>
      ),
    },
    hard: {
      submit: () => {
        saveProfile({ struggles: struggles.trim() });
        next();
      },
      body: (
        <>
          {heading(
            (() => {
              const hard = p.subjects.filter((s) => p.feelings[s] === "hard").map((s) => subjectById(s).name);
              return hard.length ? `What is hard about ${hard.slice(0, 2).join(" and ")}?` : say("What do you want to get better at?", `What should ${p.name} get better at?`);
            })(),
            say("Say it the way you would tell a friend. Name a topic if you can.", "In your own words. Name a topic if you can."),
          )}
          <TextArea label="What is hard" hideLabel maxLength={800} placeholder="I get lost when the question is in words..." value={struggles} onChange={(e) => setStruggles(e.target.value)} />
          {cta(struggles.trim() ? "Continue" : "I am not sure yet")}
        </>
      ),
    },
    goal: {
      submit: () => {
        saveProfile({ goal });
        next();
      },
      body: (
        <>
          {heading(say("What grade are you aiming for?", `What grade is ${p.name} aiming for?`), `${kind === "institute" ? "A1 is the top." : "On the WASSCE scale."} Aim for what you want, not what you got last time.`)}
          <GoalDial goal={goal} onChange={(g) => { tick(true); saveProfile({ goal: g }); }} />
          {cta()}
        </>
      ),
    },
    minutes: {
      body: (
        <>
          {heading(
            profileDays === null ? "How long each day?" : profileDays <= 1 ? "It is close. How long can you give it?" : `${profileDays} days to go. How long each day?`,
            "Pick what you can keep up on a normal day, not a perfect one.",
          )}
          <div className="grid gap-2.5" role="group" aria-label="Minutes a day">
            {MINUTES.map((m) => (
              <button key={m} type="button" aria-pressed={p.minutesPerDay === m} onClick={() => { tap(); saveProfile({ minutesPerDay: m }); }} className={`${card(p.minutesPerDay === m)} min-h-17`}>
                <span className="font-display text-[22px] font-semibold tabular-nums">{m} minutes</span>
                <span className="ml-auto text-right text-[15px] opacity-75">
                  {m === suggested && <span className="block font-semibold">Suggested</span>}
                  {profileDays !== null && profileDays > 1 && <span className="block">{studyTime(profileDays, m)} by then</span>}
                </span>
              </button>
            ))}
          </div>
          {foot(<SlideToCommit key={p.minutesPerDay} label={`Slide to commit to ${p.minutesPerDay} min`} onCommit={() => nextRef.current()} />)}
        </>
      ),
    },
    pace: {
      submit: next,
      body: (
        <>
          {heading(
            profileDays !== null && profileDays > 1 ? `That is ${studyTime(profileDays, p.minutesPerDay)} of study before the exam.` : "That is your daily promise.",
            profileDays !== null && profileDays > 1 ? `${profileDays} days, ${p.minutesPerDay} minutes at a time.` : "Small and often beats one long night.",
          )}
          <MinuteDial minutes={p.minutesPerDay} />
          {cta()}
        </>
      ),
    },
    when: {
      submit: () => {
        saveProfile({ studyTime: time.id });
        next();
      },
      body: (
        <>
          {heading(say("When do you usually study?", `When does ${p.name} usually study?`), "Drag the sun.")}
          <SunArc value={time.id} onChange={(studyTime) => saveProfile({ studyTime })} />
          <p className="mt-6 text-center" aria-hidden="true">
            <span className="block font-display text-[30px] leading-tight font-semibold">{time.label}</span>
            <span className="text-[17px] text-ink-2">{time.hours}</span>
          </p>
          {cta()}
        </>
      ),
    },
    style: {
      submit: () => {
        saveProfile({ style: p.style });
        next();
      },
      body: (() => {
        const i = STYLES.findIndex((s) => s.id === p.style);
        const s = STYLES[i];
        return (
          <>
            {heading(say("Pick your tutor.", `Pick a tutor for ${p.name}.`), "Same knowledge, different manner. You can switch at any time.")}
            <div className="flex items-end justify-center gap-3" role="group" aria-label="Tutors">
              {STYLES.map((t) => (
                <button key={t.id} type="button" aria-pressed={t.id === p.style} aria-label={`${t.name}. ${t.line}`} onClick={() => { tick(true); saveProfile({ style: t.id }); }} className="press rounded-2xl p-1">
                  <motion.span
                    className="block w-[clamp(88px,26vw,140px)] origin-bottom"
                    animate={{ scale: t.id === p.style ? 1 : 0.68, opacity: t.id === p.style ? 1 : 0.4 }}
                    transition={{ type: "spring", stiffness: 240, damping: 20 }}
                  >
                    <TutorPage who={t.id} />
                  </motion.span>
                </button>
              ))}
            </div>
            <div className="mt-6 text-center" aria-live="polite">
              <p className="font-display text-[30px] leading-tight font-semibold">{s.name}</p>
              <p className="text-[17px] text-ink-2">{s.line}</p>
              <motion.p
                key={s.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mx-auto mt-5 max-w-sm rounded-3xl rounded-bl-lg bg-wash px-5 py-4 text-left text-[17px]"
              >
                {s.sample}
              </motion.p>
            </div>
            <input
              type="range"
              min={0}
              max={2}
              step={1}
              value={i}
              aria-label="Tutor's manner, from calm to lively"
              aria-valuetext={`${s.name}. ${s.line}`}
              onChange={(e) => { tick(true); saveProfile({ style: STYLES[+e.target.value].id }); }}
              className="slide mt-5"
              style={{ "--at": `${i * 50}%` } as React.CSSProperties}
            />
            <div className="flex justify-between text-[15px] text-ink-2">
              <span>Calm</span>
              <span>Lively</span>
            </div>
            {cta(`${teacher ? "Work" : "Learn"} with ${s.name}`)}
          </>
        );
      })(),
    },
    look: { submit: next, body: (
        <>
          {heading("Light or dark?", "Slide the sun across. Dark is easier on your eyes at night.")}
          <SunSwitch />
          {cta()}
        </>
      ),
    },
    notes: {
      body: (
        <>
          {heading(
            materials.length ? "Your notes are in." : say("Do you have notes for this?", `Does ${p.name} have notes for this?`),
            materials.length || !adding ? undefined : "Your tutor will teach from these, in your teacher's own words.",
          )}
          {materials.length > 0 && (
            <ul className="mb-6 divide-y divide-line border-y border-line">
              {materials.map((m) => (
                <li key={m.id} className="flex justify-between gap-4 py-3">
                  <span className="min-w-0 truncate font-medium">{m.title}</span>
                  <span className="shrink-0 text-ink-2">Added</span>
                </li>
              ))}
            </ul>
          )}
          {adding ? (
            <AddNotes key={materials.length} subjects={p.subjects} onAdded={() => setAdding(false)} />
          ) : (
            <div className="grid gap-3">
              <button type="button" onClick={() => { tap(); setAdding(true); }} className={`${card(!materials.length)} items-start py-6`}>
                <FileText className="mt-0.5 size-7 shrink-0" />
                <span>
                  <span className="block font-display text-[23px] leading-tight font-semibold">{materials.length ? "Add more notes" : "Yes, I have notes"}</span>
                  <span className="mt-1 block text-[16px] opacity-75">A PDF, or photos of an exercise book. Best for lessons that match your class.</span>
                </span>
              </button>
              {!materials.length && (
                <button type="button" onClick={() => { tap(); next(); }} className={`${card(false)} items-start py-6`}>
                  <MessageCircle className="mt-0.5 size-7 shrink-0" />
                  <span>
                    <span className="block font-display text-[23px] leading-tight font-semibold">Not right now</span>
                    <span className="mt-1 block text-[16px] text-ink-2">Your tutor starts from what you told us. Add notes later in your library.</span>
                  </span>
                </button>
              )}
            </div>
          )}
          {(materials.length > 0 || adding) &&
            foot(
              materials.length ? (
                <Button size="lg" className="w-full md:w-auto md:min-w-52" onClick={next}>
                  Build my plan
                </Button>
              ) : (
                <Button look="plain" onClick={() => setAdding(false)} className="md:-ml-5">
                  Go back
                </Button>
              ),
            )}
        </>
      ),
    },
    build: { body: <Building name={p.name} style={p.style} ready={topics.some((t) => !t.materialId)} onDone={() => { history.replaceState(null, "", "?step=ready"); show("ready", false); }} /> },
    ready: {
      submit: () => (guest && (google || accounts) ? setSaving(true) : enterApp()),
      body: (
        <>
          {heading(teacher ? `You are set, ${p.name}.` : parent ? `${p.name}'s plan is ready.` : `${p.name}, your plan is ready.`)}
          <div className="lg:hidden">
            <PlanSheet lines={lines.slice(teacher ? 0 : 5).filter((l) => l.value)} />
          </div>
          {topics.length > 0 ? (
            <section className="max-lg:mt-12">
              <h2 className="text-[24px]">Where you start</h2>
              <ol className="mt-3">
                {[...topics]
                  .sort((a, b) => Number(b.asked) - Number(a.asked) || a.createdAt - b.createdAt || a.order - b.order)
                  .slice(0, 3)
                  .map((t, i) => (
                    <motion.li key={t.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }} className="flex gap-5 border-b border-line py-4">
                      <span className="w-7 font-display text-[28px] leading-none font-semibold">{i + 1}</span>
                      <span className="min-w-0">
                        <span className="block text-[18px] font-semibold">{t.title}</span>
                        <span className="block text-[15px] text-ink-2">{subjectById(t.subjectId).name}</span>
                      </span>
                    </motion.li>
                  ))}
              </ol>
            </section>
          ) : (
            <p className="max-w-[46ch] text-[18px] text-ink-2 max-lg:mt-12">Your first topics are chosen when you open the app.</p>
          )}
          {cta("Try EduClass free")}
        </>
      ),
    },
  };

  const screen = screens[step];
  const Panel = screen.submit ? motion.form : motion.div; // The notes screen holds a form of its own.
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-5 md:px-8">
        {at > 0 && step !== "build" ? (
          <IconButton label="Back" className="-ml-3" onClick={() => { const to = flat[at - 1] === "build" ? "notes" : flat[at - 1]; history.replaceState(null, "", `?step=${to}`); show(to, true); }}>
            <ArrowLeft className="size-5" />
          </IconButton>
        ) : (
          <Link href="/" aria-label="EduClass home" className="mr-1 grid size-11 place-items-center">
            <Mark className="size-7" />
          </Link>
        )}
        <div className="grid flex-1 auto-cols-fr grid-flow-col gap-1.5 md:mx-auto md:max-w-xl" role="group" aria-label="Setup progress">
          {chapters.map((c, i) => {
            const inside = c.indexOf(step);
            const before = chapters.slice(0, i).flat().length;
            return <Meter key={i} label={`Part ${i + 1} of ${chapters.length}`} value={inside >= 0 ? (inside + 1) / c.length : at >= before ? 1 : 0} />;
          })}
        </div>
        <SoundButton />
      </header>

      <div className="mx-auto max-w-6xl px-5 md:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-20">
        <main className="mx-auto w-full max-w-[600px]">
          <AnimatePresence mode="wait" initial={false} custom={back}>
            <Panel
              key={step}
              initial={{ opacity: 0, x: back ? -36 : 36 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: back ? 24 : -24 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={(e: React.FormEvent) => {
                e.preventDefault();
                screen.submit?.();
              }}
              className="flex min-h-[calc(100dvh-4rem)] flex-col pt-6 md:block md:pt-[7vh] md:pb-20"
            >
              {screen.body}
            </Panel>
          </AnimatePresence>
        </main>
        <aside className="hidden pt-[9vh] lg:block">
          <div className="sticky top-24">
            <PlanSheet lines={lines} />
          </div>
        </aside>
      </div>

      <Sheet open={saving} onClose={() => setSaving(false)} title={parent ? "Save the plan" : "Save your plan"}>
        <p className="-mt-2 mb-6 text-[17px] text-ink-2">An account keeps it safe if you lose or change your phone.</p>
        <AccountForm start="signup" onDone={enterApp} beforeLeaving={() => saveProfile({ onboarded: true })} />
        <Button look="plain" size="lg" className="mt-2 w-full" onClick={enterApp}>
          Continue without an account
        </Button>
        <p className="mt-1 text-center text-[15px] text-ink-3">Your work then stays on this device only.</p>
      </Sheet>
    </div>
  );
}

function SoundButton() {
  const on = useSound();
  return (
    <IconButton label={on ? "Turn sound off" : "Turn sound on"} className="-mr-3" onClick={() => { setSound(!on); if (!on) tick(true); }}>
      {on ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
    </IconButton>
  );
}

const pen = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function NeedArt({ need }: { need: Need }) {
  return (
    <svg viewBox="0 0 120 110" className="h-27 w-29 shrink-0 self-end" aria-hidden="true" {...pen}>
      {need === "test" && (
        <>
          <path d="M20 112V34Q20 26 28 26H78Q86 26 86 34V112" transform="rotate(-6 53 112)" />
          <path d="M32 58H52M32 72H60M32 86H48" transform="rotate(-6 53 112)" opacity=".5" />
          <circle cx="83" cy="42" r="23" fill="var(--gold)" />
          <path d="M83 27V42L93 49" stroke="#000" />
          <path d="M83 13V19" />
        </>
      )}
      {need === "grades" && (
        <>
          <path d="M16 112V88H38V112M38 112V66H60V112M60 112V42H82V112" />
          <path d="M82 112V20H104V112" fill="var(--gold)" />
          <path d="M18 68L42 46L60 24" strokeDasharray="1 7" />
        </>
      )}
      {need === "wassce" && (
        <>
          <path d="M14 112L22 50L68 56L61 112" />
          <path d="M34 112V36H84V112" fill="var(--bg)" className="[button[aria-pressed=true]_&]:fill-(--ink)" />
          <path d="M52 112V22H104V112" fill="var(--gold)" />
          <path d="M64 42H92M64 54H92M64 66H82" stroke="#000" />
        </>
      )}
    </svg>
  );
}

/** Six grades on a half circle. The ring fills to the marks each one needs. */
function GoalDial({ goal, onChange }: { goal: string; onChange: (id: string) => void }) {
  const g = gradeById(goal);
  const part = GRADES.indexOf(g) / (GRADES.length - 1);
  return (
    <div>
      <div className="relative mx-auto w-full max-w-[380px]">
        <svg viewBox="0 0 220 122" className="w-full" aria-hidden="true">
          <path d="M16 112A94 94 0 0 1 204 112" fill="none" stroke="var(--press)" strokeWidth="14" strokeLinecap="round" />
          <motion.path
            d="M16 112A94 94 0 0 1 204 112"
            fill="none"
            stroke="var(--gold)"
            strokeWidth="14"
            strokeLinecap="round"
            initial={false}
            animate={{ pathLength: 0.18 + part * 0.82 }}
            transition={{ type: "spring", stiffness: 130, damping: 20 }}
          />
        </svg>
        <p className="absolute inset-x-0 bottom-0 text-center" aria-live="polite">
          <span className="block font-display text-[92px] leading-[0.85] font-semibold tracking-[-0.04em]">{g.id}</span>
          <span className="mt-2 block text-[17px] text-ink-2">
            {g.name}, {g.id === "A1" ? "75% and above" : `${g.from} to ${g.to}%`}
          </span>
        </p>
      </div>
      <div className="mt-9 grid grid-cols-6 gap-1.5 sm:gap-2" role="group" aria-label="Grades">
        {GRADES.map((x) => (
          <Choice key={x.id} on={x.id === goal} onClick={() => onChange(x.id)} className="px-0 font-display text-[19px]">
            {x.id}
          </Choice>
        ))}
      </div>
    </div>
  );
}

function Building({ name, style, ready, onDone }: { name: string; style: Profile["style"]; ready: boolean; onDone: () => void }) {
  const { bridge, trialExempt, trialStatus } = useSession();
  const skipAI = bridge && !trialExempt && trialStatus !== "active";
  const [problem, setProblem] = useState("");
  const [turn, setTurn] = useState(0);
  const started = useRef(-1);
  const done = useRef(onDone);
  done.current = onDone;
  const had = useRef(ready);

  useEffect(() => {
    if (started.current === turn) return;
    started.current = turn;
    setProblem("");
    // Coming back here after a plan was made should not add the same topics twice.
    // When the trial bridge is on and the user hasn't allowed Gemini yet, defer topic generation until after Google sign-in + Allow.
    const least = new Promise((r) => setTimeout(r, skipAI ? 600 : 1600));
    const work = had.current || skipAI ? Promise.resolve() : startPath();
    Promise.all([work, least]).then(
      () => done.current(),
      (err) => setProblem(problemText(err)),
    );
  }, [turn, skipAI]);

  return (
    <div className="grid min-h-[70dvh] place-content-center justify-items-center text-center">
      <motion.div
        className="mb-9 w-32"
        animate={problem ? { y: 0 } : { y: [0, -10, 0] }}
        transition={problem ? undefined : { repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
      >
        <TutorPage who={style} />
      </motion.div>
      <h1 className="text-[34px] md:text-[44px]">Putting it together, {name}</h1>
      <div className="mt-5">
        {problem ? (
          <>
            <Problem text={problem} onRetry={() => setTurn((t) => t + 1)} className="text-left" />
            <Button look="soft" size="lg" className="mt-5" onClick={onDone}>
              Carry on and do this later
            </Button>
          </>
        ) : (
          <Thinking label="Choosing where to start" />
        )}
      </div>
    </div>
  );
}
