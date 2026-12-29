"use client";

import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Check, Trophy, X } from "@/components/icons";
import { claims, distinct, ENOUGH, pairs, shuffle, type Claim, type Pair } from "@/lib/games";
import { settle, tap } from "@/lib/sound";
import type { Question } from "@/lib/types";
import { useOne, vault } from "@/lib/vault";
import { StudyText } from "./study-text";
import { Button, LinkButton, Meter } from "./ui";

// Every game is made from questions and cards the student has already met.
const known = () => distinct(vault.all("attempt"));

function NotYet({ text }: { text: string }) {
  return (
    <div className="pt-6">
      <h2 className="text-[34px]">Not enough to play with yet</h2>
      <p className="mt-2 mb-7 text-[18px] text-ink-2">{text}</p>
      <LinkButton href="/app" size="lg">
        Go to your path
      </LinkButton>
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

  if (deck.length < ENOUGH.questions) return <NotYet text="Finish the check at the end of a lesson and its questions will be here." />;
  if (!claim) {
    return (
      <End
        game="swipe"
        value={score}
        unit={`of ${deck.length}`}
        line="These came from questions you have already met."
        again={() => {
          setDeck(claims(known(), DECK));
          setAt(0);
          setScore(0);
        }}
      />
    );
  }
  return (
    <div className="pb-36">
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
  const [all] = useState<Question[]>(known);
  const [queue, setQueue] = useState<Question[]>(() => shuffle(all));
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(ROUND_MS);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  const q = queue[0];

  useEffect(() => {
    if (end === null) return;
    const step = () => setLeft(Math.max(0, end - Date.now()));
    step();
    const timer = setInterval(step, 100);
    return () => clearInterval(timer);
  }, [end]);
  useEffect(() => () => clearTimeout(pause.current), []);

  function start() {
    clearTimeout(pause.current);
    setQueue(shuffle(all));
    setScore(0);
    setPicked(null);
    setLeft(ROUND_MS);
    setEnd(Date.now() + ROUND_MS);
  }
  function choose(i: number) {
    if (picked !== null || end === null) return;
    const right = i === q.answer;
    setPicked(i);
    if (right) {
      tap();
      setScore((s) => s + 1);
    } else setEnd(end - PENALTY_MS);
    pause.current = setTimeout(
      () => {
        setPicked(null);
        setQueue(([first, ...rest]) => (rest.length ? rest : shuffle(all).sort((a) => (a.prompt === first.prompt ? 1 : 0))));
      },
      right ? 280 : 1100,
    );
  }

  if (all.length < ENOUGH.questions) return <NotYet text="Finish the check at the end of a lesson and its questions will be here." />;
  if (end === null) {
    return (
      <div className="pt-6">
        <h2 className="text-[38px]">How many in one minute?</h2>
        <p className="mt-2 mb-8 max-w-[40ch] text-[18px] text-ink-2">You have met all of these before. A wrong answer costs three seconds.</p>
        <Button size="lg" onClick={start}>
          Start the clock
        </Button>
      </div>
    );
  }
  if (left === 0) return <End game="clock" value={score} unit="right" line="Speed comes from knowing it, so slow down on the ones you missed." again={start} />;
  return (
    <div className="pb-16">
      <div className="flex items-center gap-4">
        <div aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-press">
          <div className="h-full origin-left rounded-full bg-gold transition-transform duration-100 ease-linear" style={{ transform: `scaleX(${left / ROUND_MS})` }} />
        </div>
        <span role="timer" className="font-display text-[22px] font-semibold tabular-nums">
          {Math.ceil(left / 1000)}
        </span>
      </div>
      <p className="mt-3 text-ink-2">{score} right</p>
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

  if (round.size < ENOUGH.pairs) return <NotYet text="Make cards at the end of a lesson. Four of them are enough for a round." />;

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
    <div className="pb-16">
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
