"use client";
import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Clock, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Face } from "@/components/face";
import { Bulb, Flame, SubjectIcon, Sun, Trophy } from "@/components/icons";
import { Segments } from "@/components/segments";
import { Button, LinkButton, Problem, SelectField, Thinking } from "@/components/ui";
import { useProfile, useSession } from "@/lib/session";
import { call, type Home, useLive } from "@/lib/together";
import { type Track, TRACK_IDS, TRACKS } from "@/lib/tracks";
import { problemText } from "@/lib/tutor";

type Row = { alias: string; avatar: string; xp: number; me: boolean };
type Arena = {
  week: string;
  month: string;
  enabled: boolean;
  alias: string;
  school: string;
  region: string;
  xp: number;
  questions: { prompt: string; options: string[]; answer: number | null; why: string }[];
  runs: { subject: Track; first: number; best: number; tries: number; xp: number }[];
  leaders: Row[];
  schools: { school: string; xp: number; players: number }[];
  champions: { subject: Track; alias: string; avatar: string; xp: number }[];
  streak: number;
  record: number;
  usual: number | null;
  weeks: { week: string; xp: number }[];
};
const ICONS: Record<Track, string> = { maths: "core_maths", science: "int_science", english: "english", social: "social", computing: "ict", technical: "auto_mech" };
const SCOPES = { world: "Everyone", class: "My class", school: "My school", region: "My region", teams: "School against school" };
type Scope = keyof typeof SCOPES;
const dayName = (week: string, add = 0) =>
  new Date(Date.parse(week) + add * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

export default function Competitions() {
  const { accounts, session } = useSession();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-[34px] md:text-[44px]">Competition centre</h1>
      {!accounts || session?.provider === "guest" ? (
        <div className="study-panel">
          <p>Sign in to take weekly challenges and keep your results.</p>
          <LinkButton className="mt-4" href="/app/together">
            Go to sign in
          </LinkButton>
        </div>
      ) : (
        <Contest />
      )}
    </div>
  );
}

function Contest() {
  const [subject, select] = useState<Track>("maths");
  const [period, time] = useState<"week" | "month">("week");
  const [scope, choose] = useState<Scope>("world");
  const [group, pick] = useState("");
  const { school } = useProfile();
  const home = useLive<Home>("home", {}, 60_000, scope === "class");
  const classes = home.data?.groups.filter((g) => g.teacher) ?? [];
  const classId = group || classes[0]?.id || "";
  const noClass = scope === "class" && !classId;
  const [busy, wait] = useState(false);
  const [error, warn] = useState("");
  const [result, setResult] = useState<number | null>(null);
  const { data, problem, refresh } = useLive<Arena>(
    "arena",
    { scope: noClass || scope === "teams" ? "world" : scope, group: classId, subject, monthly: period === "month" },
    60_000,
  );
  // Changing the subject or the leaderboard asks the server again. Keep the last answer up until the new one lands.
  const [last, keep] = useState<Arena | null>(null);
  if (data && data !== last) keep(data);
  const shown = data ?? last;

  async function send(action: string, payload: object) {
    wait(true);
    warn("");
    try {
      const reply = await call<number>(action, payload);
      if (action === "compete") setResult(reply);
      await refresh();
      return true;
    } catch (e) {
      warn(problemText(e));
      return false;
    } finally {
      wait(false);
    }
  }
  if (!shown) return problem ? <Problem text={problem} onRetry={() => void refresh()} /> : <Thinking label="Getting this week’s challenges" />;

  const weekTotal = shown.runs.reduce((n, r) => n + r.xp, 0);
  const played = shown.runs.length;
  const badges = [
    { icon: Sun, label: "Showed up", how: "Finish any challenge", won: played > 0 },
    { icon: Flame, label: "Did better", how: "Beat your first round on your second", won: shown.runs.some((r) => r.best > r.first) },
    { icon: Bulb, label: "All-rounder", how: "Finish three subjects", won: played >= 3 },
    { icon: Trophy, label: "Perfect five", how: "Get all five right", won: shown.runs.some((r) => r.best === 5) },
  ];
  const entries: Row[] =
    scope === "teams"
      ? shown.schools.map((s) => ({ alias: s.school, avatar: "", xp: s.xp, me: s.school === shown.school }))
      : noClass
        ? []
        : shown.leaders;

  return (
    <div className="grid gap-10">
      {problem && <Problem text={problem} onRetry={() => void refresh()} />}
      <section className="academic-hero">
        <p className="text-[15px]">
          {dayName(shown.week)} to {dayName(shown.week, 6)}
        </p>
        <p className="mt-1 font-display text-[40px] leading-tight font-semibold">{weekTotal} XP</p>
        <dl className="mt-5 grid grid-cols-3 gap-2">
          {[
            [shown.streak, shown.streak === 1 ? "week in a row" : "weeks in a row"],
            [shown.record, "XP in your best week"],
            [`${played} of ${TRACK_IDS.length}`, "subjects this week"],
          ].map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-[14px] leading-snug">{label}</dt>
              <dd className="font-display text-[24px] font-semibold">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="text-[26px]">This week’s challenges</h2>
        <p className="mt-1 text-ink-2">Five questions each. You get two rounds, and only your best one counts.</p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {TRACK_IDS.map((t) => {
            const run = shown.runs.find((r) => r.subject === t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={subject === t}
                disabled={busy}
                onClick={() => {
                  if (t === subject) return;
                  select(t);
                  setResult(null);
                  warn("");
                }}
                className="press flex items-center gap-3 rounded-2xl border border-line p-3 text-left aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink"
              >
                <SubjectIcon id={ICONS[t]} className="size-7" />
                <span className="min-w-0">
                  <span className="block leading-tight font-semibold">{TRACKS[t].name}</span>
                  <span className="text-[14px] text-ink-2">{run ? `${run.best} of 5` : "Not played"}</span>
                </span>
              </button>
            );
          })}
        </div>
        {error && <Problem text={error} className="mt-4" />}
        {data ? (
          <Round
            key={subject + data.week}
            subject={subject}
            arena={data}
            busy={busy}
            result={result}
            onPlay={() => setResult(null)}
            onScore={(answers, attempt) => send("compete", { week: data.week, subject, answers, attempt })}
          />
        ) : (
          <div className="study-panel mt-4">
            <Thinking label="Getting the questions" />
          </div>
        )}
        <details className="mt-4 text-[15px]">
          <summary className="min-h-11 cursor-pointer py-2 font-medium">How XP works</summary>
          <p className="max-w-[60ch] text-ink-2">
            Everyone gets 20 XP for finishing, so showing up always counts. Each right answer in your best round adds 4. Doing better on
            your second round, or getting five out of five first time, adds 10. Beating your own usual score from past weeks adds 5 more.
          </p>
        </details>
      </section>

      <section>
        <h2 className="text-[26px]">Badges this week</h2>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {badges.map(({ icon: Icon, label, how, won }) => (
            <li key={label} className={`rounded-2xl p-4 ${won ? "bg-gold-wash" : "bg-wash"}`}>
              <Icon className={`mb-2 size-8 ${won ? "" : "opacity-50 grayscale"}`} />
              <b className="block">{label}</b>
              <span className="text-[14px] text-ink-2">{won ? "Earned" : how}</span>
            </li>
          ))}
        </ul>
        {shown.weeks.length > 1 && <Weeks weeks={shown.weeks} />}
      </section>

      <section className="grid gap-4">
        <h2 className="text-[26px]">Leaderboards</h2>
        <div className="study-panel">
          {shown.enabled ? (
            <p>
              You are ranked as <b>{shown.alias}</b>. {shown.school ? `Your school is ${shown.school}.` : "Your school is not on our list, so you are ranked with everyone."}
            </p>
          ) : (
            <p>
              You are playing privately. If you join, others see a made-up name, your avatar, your XP, and your school on school boards. Your real name and
              your marks never show.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              look={shown.enabled ? "soft" : "solid"}
              disabled={busy}
              onClick={() => void send("contestSettings", { visible: !shown.enabled, school: shown.enabled ? "" : school })}
            >
              {shown.enabled ? "Leave the leaderboards" : "Join the leaderboards"}
            </Button>
            {shown.enabled && shown.school && school && school !== shown.school && (
              <Button look="soft" disabled={busy} onClick={() => void send("contestSettings", { visible: true, school })}>
                Use my school from my profile
              </Button>
            )}
          </div>
        </div>
        <Segments
          label="Time"
          value={period}
          onChange={time}
          options={[
            { id: "week", name: "This week" },
            { id: "month", name: "This month" },
          ]}
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Leaderboard">
          {Object.entries(SCOPES).map(([s, label]) => (
            <button
              key={s}
              type="button"
              aria-pressed={scope === s}
              className="press min-h-11 rounded-full bg-wash px-4 text-[15px] font-semibold aria-pressed:bg-ink aria-pressed:text-bg"
              onClick={() => choose(s as Scope)}
            >
              {label}
            </button>
          ))}
        </div>
        {scope === "class" && classes.length > 1 && (
          <SelectField label="Class" value={classId} onChange={(e) => pick(e.target.value)}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
        )}
        {scope === "school" && shown.school && <p className="font-semibold">{shown.school}</p>}
        {scope === "region" && shown.region && <p className="font-semibold">{shown.region}</p>}
        {scope === "teams" && <p className="text-ink-2">Every player who joined adds their XP to their school.</p>}
        {entries.length ? (
          <Standings key={scope + period + classId} rows={entries} teams={scope === "teams"} />
        ) : (
          <p className="study-panel">
            {noClass
              ? home.problem || (home.data ? "Join a teacher’s class to see your classmates here." : "Finding your classes")
              : (scope === "school" || scope === "region") && !shown.school
                ? "Pick your school in your profile, then join the leaderboards."
                : "Nobody is on this board yet. You could be the first."}
          </p>
        )}
      </section>

      <section>
        <h2 className="text-[26px]">Subject champions</h2>
        <p className="mt-1 text-ink-2">Most XP in each subject this {period}.</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {shown.champions.map((c) => (
            <li key={c.subject} className="flex items-center gap-3 rounded-2xl border border-line p-3">
              {c.alias ? (
                <Face code={c.avatar} seed={c.alias} className="size-12" />
              ) : (
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-wash">
                  <SubjectIcon id={ICONS[c.subject]} />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] text-ink-2">{TRACKS[c.subject].name}</span>
                <b className="block truncate">{c.alias || "Open to anyone"}</b>
              </span>
              {c.xp > 0 && <span className="shrink-0 text-[15px]">{c.xp} XP</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

const ROUND_SECONDS = 300;
const MAX_STRIKES = 3;
const STRIKE_DEBOUNCE_MS = 1200;

const formatClock = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
};

const fairPlayKey = (week: string, subject: Track) => `educlass:fairplay:${week}:${subject}`;

function Round({
  subject,
  arena,
  busy,
  result,
  onPlay,
  onScore,
}: {
  subject: Track;
  arena: Arena;
  busy: boolean;
  result: number | null;
  onPlay: () => void;
  onScore: (answers: number[], attempt: number) => Promise<boolean>;
}) {
  const [playing, play] = useState(false);
  const [answers, set] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [strikes, setStrikes] = useState(0);
  const [notice, setNotice] = useState("");
  const [autoReason, setAutoReason] = useState("");
  const [verifiedFairPlay, setVerifiedFairPlay] = useState(false);

  const run = arena.runs.find((r) => r.subject === subject);
  const over = run?.tries === 2;
  const panel = useRef<HTMLDivElement>(null);

  const answersRef = useRef(answers);
  const strikesRef = useRef(strikes);
  const runRef = useRef(run);
  const onScoreRef = useRef(onScore);
  const submittingRef = useRef(false);
  const lastStrikeAtRef = useRef(0);

  answersRef.current = answers;
  strikesRef.current = strikes;
  runRef.current = run;
  onScoreRef.current = onScore;

  // Hydrate Verified Fair Play status for completed rounds this week.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(fairPlayKey(arena.week, subject));
      setVerifiedFairPlay(saved === "1");
    } catch {
      setVerifiedFairPlay(false);
    }
  }, [arena.week, subject]);

  // The questions fold away when a round ends, so bring the result back into view.
  useEffect(() => {
    if (result !== null) panel.current?.scrollIntoView({ block: "start" });
  }, [result]);

  async function submitRound(autoSubmittedBecause?: string) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      const total = arena.questions.length;
      const payload = Array.from({ length: total }, (_, i) => {
        const picked = answersRef.current[i];
        return typeof picked === "number" ? picked : -1;
      });
      const ok = await onScoreRef.current(payload, runRef.current?.tries ?? 0);
      if (ok) {
        const clean = !autoSubmittedBecause && strikesRef.current === 0;
        setVerifiedFairPlay(clean);
        try {
          window.localStorage.setItem(fairPlayKey(arena.week, subject), clean ? "1" : "0");
        } catch {}
        setAutoReason(autoSubmittedBecause ?? "");
        setNotice("");
        play(false);
        set([]);
      }
    } finally {
      submittingRef.current = false;
    }
  }

  // Countdown timer while a timed round is active (wall-clock deadline avoids drift & updater side effects).
  useEffect(() => {
    if (!playing || over) return;
    const deadline = Date.now() + ROUND_SECONDS * 1000;
    setSecondsLeft(ROUND_SECONDS);
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        window.clearInterval(timer);
        void submitRound("Time expired — your round was submitted automatically.");
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [playing, over]);

  // Lightweight 3-strike anti-tab-switch guard (visibilitychange + blur).
  useEffect(() => {
    if (!playing || over) return;
    const recordStrike = () => {
      const now = Date.now();
      if (now - lastStrikeAtRef.current < STRIKE_DEBOUNCE_MS) return;
      lastStrikeAtRef.current = now;
      const next = strikesRef.current + 1;
      strikesRef.current = next;
      setStrikes(next);
      if (next >= MAX_STRIKES) {
        void submitRound("Auto-submitted after 3 tab switches (Fair Play limit).");
      } else {
        setNotice(
          `Tab switch detected (${next}/${MAX_STRIKES}). Stay on this page — reaching ${MAX_STRIKES} switches auto-submits your round.`,
        );
      }
    };
    const onVisibility = () => {
      if (document.hidden) recordStrike();
    };
    const onBlur = () => recordStrike();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
    };
  }, [playing, over]);

  const blockClipboard = (e: React.SyntheticEvent) => {
    if (!playing || over) return;
    e.preventDefault();
    setNotice("Copy and paste are disabled during timed competition rounds.");
  };

  const left = arena.questions.filter((_, i) => answers[i] === undefined).length;
  return (
    <div ref={panel} className="study-panel relative mt-4 scroll-mt-20 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[22px]">{TRACKS[subject].name}</h3>
          {run && verifiedFairPlay && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-yes-wash px-3 py-1 text-[13px] font-semibold text-yes">
              <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
              Verified Fair Play
            </span>
          )}
        </div>
        <span className="text-[15px] text-ink-2">{run ? `Round ${run.tries} of 2 done · ${run.xp} XP` : "Two rounds left"}</span>
      </div>
      <p className="mt-1 text-ink-2">{TRACKS[subject].line}</p>
      {autoReason && !playing && (
        <div role="status" className="mt-4 flex items-start gap-2.5 rounded-2xl border border-line bg-wash p-3.5 text-[14px]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-no" aria-hidden="true" />
          <span>{autoReason}</span>
        </div>
      )}
      {result !== null && run && <Celebration score={result} run={run} usual={arena.usual} verified={verifiedFairPlay} />}

      {playing || over ? (
        <form
          className="mt-5 grid gap-7"
          onPaste={blockClipboard}
          onCopy={blockClipboard}
          onCut={blockClipboard}
          onContextMenu={blockClipboard}
          onSubmit={async (e) => {
            e.preventDefault();
            await submitRound();
          }}
        >
          {playing && !over && (
            <div className="rounded-2xl border border-line bg-wash p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-4 shrink-0 text-yes" aria-hidden="true" />
                  Timed Fair Play mode
                </span>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className={strikes > 0 ? "text-no" : "text-ink-2"}>
                    Tab switches: {strikes}/{MAX_STRIKES}
                  </span>
                  <span
                    role="timer"
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                      secondsLeft <= 30 ? "bg-no-wash text-no" : "bg-bg text-ink"
                    }`}
                  >
                    <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                    {formatClock(secondsLeft)}
                  </span>
                </div>
              </div>
              <p className="mt-1.5 text-[13px] text-ink-2">
                Stay on this tab to earn a Verified Fair Play badge. Copy/paste is blocked, and {MAX_STRIKES} tab switches or running out of time auto-submits your round.
              </p>
              {notice && (
                <p role="alert" className="mt-2 flex items-center gap-1.5 text-[13px] font-semibold text-no">
                  <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                  {notice}
                </p>
              )}
            </div>
          )}
          {arena.questions.map((q, i) => (
            <fieldset key={q.prompt} disabled={busy || over} className={playing && !over ? "select-none" : undefined}>
              <legend className="mb-3 font-semibold">
                {i + 1}. {q.prompt}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((o, j) => (
                  <label
                    key={j}
                    className={`flex min-h-12 items-center gap-3 rounded-xl px-4 py-2.5 has-focus-visible:outline-2 has-focus-visible:outline-ink ${
                      q.answer === j ? "bg-yes-wash text-yes" : answers[i] === j ? "bg-ink text-bg" : "bg-wash"
                    } ${over ? "" : "cursor-pointer"}`}
                  >
                    {!over && (
                      <input
                        type="radio"
                        required
                        name={`q${i}`}
                        className="sr-only"
                        checked={answers[i] === j}
                        onChange={() => {
                          const next = answers.slice();
                          next[i] = j;
                          set(next);
                        }}
                      />
                    )}
                    <span className="wrap-anywhere">{o}</span>
                    {q.answer === j && <span className="ml-auto shrink-0 text-[14px]">Right answer</span>}
                  </label>
                ))}
              </div>
              {q.why && <p className="mt-2 text-[15px] text-ink-2">{q.why}</p>}
            </fieldset>
          ))}
          {!over && (
            <Button type="submit" size="lg" disabled={busy || left > 0}>
              {left ? `${left} left to answer` : "Finish round"}
            </Button>
          )}
        </form>
      ) : (
        <div className="mt-5 grid gap-3">
          <p className="flex items-center gap-2 text-[14px] text-ink-2">
            <ShieldCheck className="size-4 shrink-0 text-yes" aria-hidden="true" />
            Timed 5-minute Fair Play round · Stay on this tab without switching to earn a Verified Fair Play badge.
          </p>
          <div>
            <Button
              size="lg"
              disabled={busy}
              onClick={() => {
                onPlay();
                strikesRef.current = 0;
                lastStrikeAtRef.current = 0;
                setStrikes(0);
                setSecondsLeft(ROUND_SECONDS);
                setNotice("");
                setAutoReason("");
                play(true);
              }}
            >
              {run ? "Play your second round" : "Start"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Loose pages thrown in the air. Everyone who finishes gets them, and a better round throws more. */
function Celebration({
  score,
  run,
  usual,
  verified,
}: {
  score: number;
  run: Arena["runs"][number];
  usual: number | null;
  verified: boolean;
}) {
  const still = useReducedMotion();
  const better = run.tries === 2 && run.best > run.first;
  const self = usual !== null && run.first > usual;
  const [title, line] = better
    ? ["You did better", `From ${run.first} to ${run.best}. That is what practice does.`]
    : score === 5
      ? ["Five out of five", "Every one of them right."]
      : self
        ? ["Better than your usual", `You got ${score} of 5, above your average.`]
        : score >= 3
          ? ["Good round", `You got ${score} of 5.`]
          : ["You finished it", `You got ${score} of 5. ${run.tries < 2 ? "Have another go when you are ready." : "Read the reasons below. They will help next week."}`];
  const pages = still ? 0 : 10 + score * 4;
  return (
    <div className="relative mt-5 rounded-2xl bg-gold-wash p-5" role="status">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {Array.from({ length: pages }, (_, i) => {
          const x = ((i * 73) % 100) / 100 - 0.5;
          return (
            <motion.span
              key={i}
              className="absolute top-1/2 left-1/2 h-5 w-3.5 rounded-[3px] border border-ink"
              style={{ background: ["var(--gold)", "var(--bg)", "var(--ink)"][i % 3] }}
              initial={{ x: 0, y: 0, opacity: 0, rotate: 0, scale: 0.4 }}
              animate={{ x: x * 620, y: [0, -90 - ((i * 37) % 90), 260], opacity: [0, 1, 1, 0], rotate: (i % 2 ? 1 : -1) * (180 + ((i * 53) % 240)), scale: 1 }}
              transition={{ duration: 1.7 + (i % 5) * 0.16, ease: "easeOut", delay: (i % 6) * 0.03 }}
            />
          );
        })}
      </div>
      <div className="relative flex flex-wrap items-center gap-2.5">
        <p className="font-display text-[26px] font-semibold">{title}</p>
        {verified && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-yes-wash px-3 py-1 text-[13px] font-semibold text-yes">
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            Verified Fair Play
          </span>
        )}
      </div>
      <p className="relative mt-1">{line}</p>
    </div>
  );
}

function Weeks({ weeks }: { weeks: Arena["weeks"] }) {
  const top = Math.max(...weeks.map((w) => w.xp));
  return (
    <figure className="mt-6">
      <figcaption className="font-medium">Your XP, week by week</figcaption>
      <div className="mt-3 flex items-end gap-2">
        {weeks.map((w) => (
          <div key={w.week} className="min-w-0 flex-1 text-center text-[13px]">
            <span className="tabular-nums">{w.xp}</span>
            <div className={`mx-auto my-1 max-w-9 rounded-md ${w.xp === top ? "bg-gold" : "bg-edge"}`} style={{ height: 6 + (w.xp / top) * 72 }} />
            <span className="text-ink-2">{new Date(w.week).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}

function Badge({ row, teams, className }: { row: Row; teams: boolean; className: string }) {
  if (!teams) return <Face code={row.avatar} seed={row.alias} className={className} />;
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-full border border-line bg-bg font-display font-semibold ${className}`} aria-hidden="true">
      {row.alias
        .split(/\s+/)
        .filter((w) => /^[A-Z]/.test(w))
        .slice(0, 2)
        .map((w) => w[0])
        .join("")}
    </span>
  );
}

function Standings({ rows, teams }: { rows: Row[]; teams: boolean }) {
  const [all, expand] = useState(false);
  const rank = (r: Row) => rows.findIndex((x) => x.xp === r.xp) + 1;
  const STEP = [
    { tall: 116, fill: "#f6b42c" },
    { tall: 84, fill: "#d9d9d9" },
    { tall: 62, fill: "#c89a74" },
  ];
  return (
    <div className="study-panel">
      <ol className="flex items-end justify-center gap-1.5">
        {[1, 0, 2].map((i) => {
          const r = rows[i];
          if (!r) return null;
          const place = rank(r);
          const step = STEP[place - 1];
          return (
            <li key={r.alias} className="min-w-0 max-w-40 flex-1 text-center">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + (2 - i) * 0.12, type: "spring", stiffness: 260, damping: 20 }}
              >
                <Badge row={r} teams={teams} className={i === 0 ? "mx-auto size-20 text-[24px]" : "mx-auto size-14 text-[18px]"} />
                <p className="mt-1 line-clamp-3 text-[14px] leading-tight font-semibold wrap-anywhere">
                  {r.alias}
                  {r.me && (teams ? " (yours)" : " (you)")}
                </p>
                <p className="mb-2 text-[14px] text-ink-2">{r.xp} XP</p>
              </motion.div>
              <motion.div
                className="origin-bottom overflow-hidden rounded-t-xl text-black"
                style={{ height: step.tall, background: step.fill }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: (2 - i) * 0.12, type: "spring", stiffness: 190, damping: 22 }}
              >
                <span className="block pt-2 font-display text-[30px] font-semibold">{place}</span>
              </motion.div>
            </li>
          );
        })}
      </ol>
      <ol start={4}>
        {rows.slice(3, all ? undefined : 10).map((r) => (
          <li key={r.alias} className={`flex items-center gap-3 border-t border-line py-2.5 ${r.me ? "font-semibold" : ""}`}>
            <span className="w-7 text-right tabular-nums">{rank(r)}</span>
            <Badge row={r} teams={teams} className="size-10 text-[14px]" />
            <span className="min-w-0 flex-1 wrap-anywhere">
              {r.alias}
              {r.me && (teams ? " (yours)" : " (you)")}
            </span>
            <span className="shrink-0 tabular-nums">{r.xp} XP</span>
          </li>
        ))}
      </ol>
      {rows.length > 10 && (
        <Button look="plain" onClick={() => expand(!all)}>
          {all ? "Show less" : "Show everyone"}
        </Button>
      )}
    </div>
  );
}
