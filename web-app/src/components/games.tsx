"use client";

import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, Trophy, X } from "@/components/icons";
import { backgroundJobs } from "@/lib/background-jobs";
import { resources } from "@/lib/curriculum";
import { claims, distinct, ENOUGH, pairs, shuffle, type Claim, type Pair } from "@/lib/games";
import { useProfile } from "@/lib/session";
import { settle, tap } from "@/lib/sound";
import { curriculumIds, mySubjects, offeredSubjects, subjectById } from "@/lib/subjects";
import { addTopic } from "@/lib/tutor";
import type { Question } from "@/lib/types";
import { useOne, vault } from "@/lib/vault";
import { AIProgressBar } from "./ai-progress";
import { StudyText } from "./study-text";
import { Button, Field, LinkButton, Meter, Problem, SelectField } from "./ui";

// Every game can pull from questions/cards in vault, or generate a fresh AI set on the fly.
const known = () => distinct(vault.all("attempt"));

function gameTopicsFor(subjectId: string): string[] {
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

function QuickGameSet({
  mode,
  gameName,
  onReady,
}: {
  mode: "questions" | "cards";
  gameName: string;
  onReady: () => void;
}) {
  const profile = useProfile();
  const subjects = useMemo(() => offeredSubjects(profile), [profile]);
  const defaultSubject = mySubjects(profile)[0] || subjects[0]?.id || "core_maths";
  const gameId = gameName.toLowerCase().includes("match")
    ? "match"
    : gameName.toLowerCase().includes("clock")
      ? "clock"
      : "swipe";
  const jobId = `game-set:${gameId}`;
  const bgJob = useSyncExternalStore(
    backgroundJobs.subscribe,
    () => backgroundJobs.get<boolean>(jobId),
    () => undefined,
  );
  const [subjectId, setSubjectId] = useState(defaultSubject);
  const [topicInput, setTopicInput] = useState("");
  const [problem, setProblem] = useState("");

  const activeSubject = subjects.some((s) => s.id === subjectId) ? subjectId : defaultSubject;
  const suggestions = useMemo(() => gameTopicsFor(activeSubject), [activeSubject]);
  const busy = bgJob?.status === "running";

  useEffect(() => {
    if (bgJob?.status === "ready") {
      backgroundJobs.clear(jobId);
      const enough = mode === "questions" ? known().length >= ENOUGH.questions : pairs(vault.all("card"), ENOUGH.pairs).length >= ENOUGH.pairs;
      if (enough) onReady();
      else setProblem(`Could not generate enough ${mode === "cards" ? "cards" : "questions"} right now. Try again.`);
    } else if (bgJob?.status === "error" && bgJob.error) {
      setProblem(bgJob.error);
      backgroundJobs.clear(jobId);
    }
  }, [bgJob, jobId, mode, onReady]);

  async function generate() {
    if (busy) return;
    setProblem("");
    const title = topicInput.trim() || suggestions[0] || `${subjectById(activeSubject).name} core review`;
    const existing = vault
      .all("topic")
      .find((t) => t.subjectId === activeSubject && t.title.trim().toLowerCase() === title.toLowerCase());
    const topicId =
      existing?.id ??
      addTopic({
        title,
        summary: `Quick ${gameName} set on ${title}`,
        subjectId: activeSubject,
      });
    await backgroundJobs.startGameSetJob({ gameId, topicId, title, kind: mode });
  }

  return (
    <div className="pt-4 pb-16">
      <h2 className="text-[32px] leading-tight">Generate a quick set for {gameName}</h2>
      <p className="mt-2 text-[17px] text-ink-2">
        Pick any subject and topic below — EduClass will create fresh {mode === "cards" ? "flashcards" : "questions"} and start immediately.
      </p>

      <div className="mt-6 grid gap-3 rounded-[28px] border border-line bg-wash p-5">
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
          label="Topic (optional — or pick one below)"
          value={topicInput}
          onChange={(e) => setTopicInput(e.target.value)}
          placeholder={suggestions[0] || `e.g. ${subjectById(activeSubject).name} fundamentals`}
        />

        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Curriculum topics">
            {suggestions.slice(0, 6).map((t) => {
              const picked = topicInput.trim().toLowerCase() === t.toLowerCase();
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopicInput(t)}
                  className={`press rounded-full border px-3 py-1.5 text-[13px] font-medium ${
                    picked ? "border-ink bg-ink text-bg" : "border-line bg-bg text-ink-2 hover:border-edge hover:text-ink"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        )}

        {problem && <Problem text={problem} onRetry={() => void generate()} />}

        {busy ? (
          <AIProgressBar
            className="mt-1"
            label={bgJob?.label || `Building your ${gameName.toLowerCase()} set`}
            kind="game"
            startedAt={bgJob?.startedAt}
            hint="Session saver is on — feel free to check other pages while AI builds your set."
          />
        ) : (
          <div className="flex flex-wrap gap-2 pt-2">
            <Button size="lg" onClick={() => void generate()}>
              Generate quick game set with AI
            </Button>
            <LinkButton href="/app/practice" look="soft" size="lg" className="border border-line bg-bg">
              Back to practice
            </LinkButton>
          </div>
        )}
      </div>
    </div>
  );
}

/** Keeps the best result and says when it was beaten. `lower` is for games where less is better. */
function End({ game, value, unit, line, lower, again }: { game: string; value: number; unit: string; line: string; lower?: boolean; again: () => void }) {
  const [before] = useState(() => vault.get("best", game)?.value);
  const better = value > 0 && (before === undefined || (lower ? value < before : value > before));
  useEffect(() => {
    settle();
    if (better) vault.put("best", game, { value });
  }, [better, game, value]);
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="pt-4">
      {better && <Trophy className="mb-4 size-12" />}
      <p className="font-display text-[88px] leading-none font-semibold tracking-tight tabular-nums">
        {value}
        <span className="ml-3 text-[28px] tracking-normal text-ink-2">{unit}</span>
      </p>
      <h2 className="mt-3 text-[30px]">{better ? (before === undefined ? "Your first score" : "Your best yet") : `Your best is ${before ?? 0}`}</h2>
      <p className="mt-2 text-[18px] text-ink-2">{line}</p>
      <div className="mt-8 flex flex-wrap gap-2">
        <Button size="lg" onClick={again}>
          Play again
        </Button>
        <LinkButton href="/app/practice" look="soft" size="lg">
          Done
        </LinkButton>
      </div>
    </motion.div>
  );
}

const DECK = 12;

/** Throw the card right if the answer is right, left if it is wrong. */
export function SwipeGame() {
  const [deck, setDeck] = useState<Claim[]>(() => claims(known(), DECK));
  const [at, setAt] = useState(0);
  const [score, setScore] = useState(0);
  const [slip, setSlip] = useState<Claim | null>(null);
  const [way, setWay] = useState(1);
  const claim = deck[at];

  function judge(saidTrue: boolean) {
    if (!claim || slip) return;
    setWay(saidTrue ? 1 : -1);
    if (saidTrue === claim.isTrue) {
      tap();
      setScore((s) => s + 1);
      setAt((n) => n + 1);
    } else setSlip(claim);
  }
  const latest = useRef(judge);
  latest.current = judge;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") latest.current(true);
      if (e.key === "ArrowLeft") latest.current(false);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  if (deck.length < ENOUGH.questions) {
    return (
      <QuickGameSet
        mode="questions"
        gameName="Right or wrong"
        onReady={() => {
          setDeck(claims(known(), DECK));
          setAt(0);
          setScore(0);
          setSlip(null);
        }}
      />
    );
  }
  if (!claim) {
    return (
      <End
        game="swipe"
        value={score}
        unit={`of ${deck.length}`}
        line="Keep swiping to sharpen your recall."
        again={() => {
          setDeck(claims(known(), DECK));
          setAt(0);
          setScore(0);
        }}
      />
    );
  }
  return (
    <div
      className="pb-36 select-none"
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Meter value={at / deck.length} label="Cards done" />
      <div className="relative mt-6 grid min-h-[50dvh]">
        {deck[at + 1] && <div aria-hidden="true" className="absolute inset-x-4 top-3 -bottom-3 rounded-[32px] border border-line bg-bg" />}
        <AnimatePresence custom={way} initial={false}>
          <SwipeCard key={at} claim={claim} way={way} still={slip !== null} onThrow={judge} />
        </AnimatePresence>
      </div>
      <div className="safe-bottom fixed inset-x-0 bottom-0 bg-bg pt-3">
        <div className="mx-auto max-w-2xl px-5" aria-live="polite">
          {slip ? (
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
              <p className="font-display text-[21px] font-semibold text-no">{slip.isTrue ? "That one was right" : "That one was wrong"}</p>
              {!slip.isTrue && <StudyText text={`It is ${slip.question.options[slip.question.answer]}`} className="mt-1 font-medium" />}
              {slip.question.explanation && <StudyText text={slip.question.explanation} className="mt-1 max-h-28 overflow-y-auto text-[15px] text-ink-2" />}
              <Button
                size="lg"
                className="mt-4 w-full"
                onClick={() => {
                  setSlip(null);
                  setAt((n) => n + 1);
                }}
              >
                Next card
              </Button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button look="soft" size="lg" onClick={() => judge(false)}>
                <X className="size-5" /> Wrong
              </Button>
              <Button size="lg" onClick={() => judge(true)}>
                <Check className="size-5" /> Right
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SwipeCard({ claim, way, still, onThrow }: { claim: Claim; way: number; still: boolean; onThrow: (saidTrue: boolean) => void }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-11, 11]);
  const right = useTransform(x, [20, 110], [0, 1]);
  const wrong = useTransform(x, [-110, -20], [1, 0]);
  const drop = (_: unknown, info: PanInfo) => {
    const reach = info.offset.x + info.velocity.x * 0.18;
    if (Math.abs(reach) > 110) onThrow(reach > 0);
  };
  return (
    <motion.div
      style={{ x, rotate }}
      drag={still ? false : "x"}
      dragSnapToOrigin
      dragElastic={0.9}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={drop}
      initial={{ scale: 0.96, y: 12 }}
      animate={{ scale: 1, y: 0 }}
      variants={{ gone: (to: number) => ({ x: to * 620, rotate: to * 18, opacity: 0, transition: { duration: 0.32, ease: [0.3, 0, 0.6, 1] } }) }}
      exit="gone"
      custom={way}
      whileDrag={{ cursor: "grabbing" }}
      className="relative z-10 col-start-1 row-start-1 flex touch-pan-y cursor-grab flex-col rounded-[32px] border border-line bg-wash p-7 shadow-lift select-none"
    >
      <motion.span aria-hidden="true" style={{ opacity: right }} className="absolute top-5 left-5 rounded-full bg-ink px-4 py-1.5 font-semibold text-bg">
        Right
      </motion.span>
      <motion.span aria-hidden="true" style={{ opacity: wrong }} className="absolute top-5 right-5 rounded-full bg-ink px-4 py-1.5 font-semibold text-bg">
        Wrong
      </motion.span>
      <StudyText text={claim.question.prompt} className="mt-9 text-[20px] leading-snug font-medium" />
      <div className="mt-auto pt-8">
        <p className="text-[15px] text-ink-2">Is this the answer?</p>
        <StudyText text={claim.question.options[claim.shown]} className="mt-1 font-display text-[28px] leading-tight font-semibold" />
      </div>
    </motion.div>
  );
}

const ROUND_MS = 60_000;
const PENALTY_MS = 3000;

/** One minute. A wrong answer costs three seconds. */
export function BeatTheClock() {
  const [all, setAll] = useState<Question[]>(known);
  const [queue, setQueue] = useState<Question[]>(() => shuffle(all));
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(ROUND_MS);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  const q = queue[0];

  useEffect(() => {
    if (end === null) return;
    let raf = 0;
    const step = () => {
      const rem = Math.max(0, end - Date.now());
      setLeft(rem);
      if (rem > 0) raf = requestAnimationFrame(step);
      else clearTimeout(pause.current);
    };
    step();
    return () => cancelAnimationFrame(raf);
  }, [end]);
  useEffect(() => () => clearTimeout(pause.current), []);

  function start(pool: Question[] = all) {
    clearTimeout(pause.current);
    setQueue(shuffle(pool));
    setScore(0);
    setPicked(null);
    setLeft(ROUND_MS);
    setEnd(Date.now() + ROUND_MS);
  }
  function choose(i: number) {
    if (picked !== null || end === null || left === 0 || !q) return;
    const right = i === q.answer;
    setPicked(i);
    if (right) {
      tap();
      setScore((s) => s + 1);
    } else {
      setEnd((prev) => (prev === null ? null : Math.max(Date.now(), prev - PENALTY_MS)));
    }
    pause.current = setTimeout(
      () => {
        setPicked(null);
        setQueue(([first, ...rest]) => (rest.length ? rest : shuffle(all).sort((a) => (a.prompt === first.prompt ? 1 : 0))));
      },
      right ? 280 : 1100,
    );
  }

  if (all.length < ENOUGH.questions) {
    return (
      <QuickGameSet
        mode="questions"
        gameName="Beat the clock"
        onReady={() => {
          const fresh = known();
          setAll(fresh);
          start(fresh);
        }}
      />
    );
  }
  if (end === null) {
    return (
      <div className="pt-6">
        <h2 className="text-[38px]">How many in one minute?</h2>
        <p className="mt-2 mb-8 max-w-[40ch] text-[18px] text-ink-2">Answer as many as you can in 60 seconds. A wrong answer costs three seconds.</p>
        <Button size="lg" onClick={() => start()}>
          Start the clock
        </Button>
      </div>
    );
  }
  if (left === 0) return <End game="clock" value={score} unit="right" line="Speed comes from knowing it, so slow down on the ones you missed." again={() => start()} />;
  return (
    <div
      className="pb-16 select-none"
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="flex items-center gap-4">
        <div aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-press">
          <div className="h-full origin-left rounded-full bg-gold" style={{ transform: `scaleX(${left / ROUND_MS})` }} />
        </div>
        <span role="timer" className="font-display text-[22px] font-semibold tabular-nums">
          {Math.ceil(left / 1000)}
        </span>
      </div>
      <p className="mt-3 text-ink-2">{score} right</p>
      {q && (
        <motion.div key={q.prompt} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
          <StudyText text={q.prompt} className="mt-6 text-[21px] leading-snug font-medium" />
          <div className="mt-6 grid gap-2.5" role="group" aria-label="Answers">
            {q.options.map((o, i) => {
              const good = picked !== null && i === q.answer;
              const bad = picked === i && !good;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => choose(i)}
                  className={`press flex min-h-15 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[17px] ${good ? "border-yes bg-yes-wash" : bad ? "border-no bg-no-wash" : "border-line"}`}
                >
                  <StudyText text={o} className="min-w-0 flex-1" />
                  {good && <Check className="size-5 shrink-0 text-yes" aria-label="Correct answer" />}
                  {bad && <X className="size-5 shrink-0 text-no" aria-label="Your answer" />}
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
}

interface Tile {
  key: string;
  id: string;
  text: string;
}
const deal = () => {
  const set: Pair[] = pairs(vault.all("card"), ENOUGH.pairs);
  const tiles: Tile[] = shuffle(set.flatMap((p) => [
    { key: `${p.id}f`, id: p.id, text: p.front },
    { key: `${p.id}b`, id: p.id, text: p.back },
  ]));
  return { size: set.length, tiles };
};

/** Find the two cards that belong together. */
export function MatchUp() {
  const [round, setRound] = useState(deal);
  const [open, setOpen] = useState<Tile | null>(null);
  const [gone, setGone] = useState<string[]>([]);
  const [miss, setMiss] = useState<string[]>([]);
  const [began, setBegan] = useState(() => Date.now());
  const [seconds, setSeconds] = useState(0);
  const best = useOne("best", "match")?.value;

  if (round.size < ENOUGH.pairs) {
    return (
      <QuickGameSet
        mode="cards"
        gameName="Match up"
        onReady={() => {
          setRound(deal());
          setOpen(null);
          setGone([]);
          setMiss([]);
          setSeconds(0);
          setBegan(Date.now());
        }}
      />
    );
  }

  function touch(t: Tile) {
    if (gone.includes(t.id) || miss.length) return;
    if (open?.key === t.key) return setOpen(null);
    if (!open) return setOpen(t);
    if (open.id === t.id) {
      tap();
      const all = [...gone, t.id];
      setGone(all);
      if (all.length === round.size) setSeconds(Math.max(1, Math.round((Date.now() - began) / 1000)));
    } else {
      setMiss([open.key, t.key]);
      setTimeout(() => setMiss([]), 420);
    }
    setOpen(null);
  }

  if (seconds) {
    return (
      <End
        game="match"
        value={seconds}
        unit={seconds === 1 ? "second" : "seconds"}
        lower
        line="All matched. Faster is better here."
        again={() => {
          setRound(deal());
          setGone([]);
          setSeconds(0);
          setBegan(Date.now());
        }}
      />
    );
  }
  return (
    <div
      className="pb-16 select-none"
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <p className="mb-5 text-ink-2">
        Tap two that belong together.{best ? ` Your best is ${best} seconds.` : ""}
      </p>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {round.tiles.map((t) => {
          const done = gone.includes(t.id);
          const on = open?.key === t.key;
          return (
            <motion.button
              key={t.key}
              type="button"
              aria-pressed={on}
              disabled={done}
              onClick={() => touch(t)}
              animate={miss.includes(t.key) ? { x: [0, -7, 7, -4, 0] } : done ? { opacity: 0, scale: 0.85 } : { x: 0, opacity: 1, scale: 1 }}
              transition={{ duration: miss.includes(t.key) ? 0.36 : 0.22 }}
              className={`grid min-h-28 place-items-center rounded-3xl border-2 p-4 text-center text-[16px] leading-snug font-medium transition-colors duration-150 ${on ? "border-ink bg-ink text-bg" : miss.includes(t.key) ? "border-no bg-no-wash" : "border-line bg-wash"}`}
            >
              <StudyText text={t.text} className="w-full min-w-0" />
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
