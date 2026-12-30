"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FocusScreen } from "@/components/focus-screen";
import { Check, Trophy, X } from "@/components/icons";
import { StudyText } from "@/components/study-text";
import { Button, LinkButton, Problem, Thinking } from "@/components/ui";
import { useProfile } from "@/lib/session";
import { settle, tap } from "@/lib/sound";
import { call, useLive, type LiveQuiz } from "@/lib/together";
import { problemText } from "@/lib/tutor";

const SECONDS = 20;

export default function PlayPage() {
  const { code } = useParams<{ code: string }>();
  const { name } = useProfile();
  const { data: q, problem, refresh } = useLive<LiveQuiz>("quiz", { code }, 1200);
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState("");
  const [picked, setPicked] = useState<{ turn: number; i: number } | null>(null);

  async function act(action: string, body: object) {
    setBusy(true);
    setWrong("");
    try {
      await call(action, { code, name, ...body });
      await refresh();
    } catch (err) {
      setWrong(problemText(err));
      setPicked(null);
    }
    setBusy(false);
  }

  if (!q) {
    return (
      <FocusScreen title="Live quiz">
        {problem ? (
          <>
            <h2 className="mb-6 text-[30px]">{problem}</h2>
            <LinkButton href="/app/quiz">Back to live quiz</LinkButton>
          </>
        ) : (
          <Thinking label="Finding the quiz" />
        )}
      </FocusScreen>
    );
  }
  const chosen = q.chosen ?? (picked?.turn === q.turn ? picked.i : null);
  const lastOne = q.turn + 1 === q.total;

  return (
    <FocusScreen title={q.title}>
      {(wrong || problem) && <Problem text={wrong || problem} className="mb-5" />}
      {!q.in ? (
        <>
          <h2 className="text-[34px]">{q.over ? "This quiz has finished" : "Ready to play?"}</h2>
          {!q.over && (
            <Button size="lg" className="mt-6" disabled={busy} onClick={() => void act("joinQuiz", {})}>
              Join as {name}
            </Button>
          )}
        </>
      ) : q.over ? (
        <Result q={q} />
      ) : q.turn < 0 ? (
        <>
          <p className="text-ink-2">Friends join with this code</p>
          <p className="font-display text-[64px] leading-tight font-semibold tracking-wide tabular-nums select-all">
            {code.slice(0, 3)} {code.slice(3)}
          </p>
          <h2 className="mt-8 text-[22px]">
            {q.host
              ? q.players.length === 0
                ? "Waiting for players to join"
                : q.players.length === 1
                  ? "1 player is in"
                  : `${q.players.length} players are in`
              : q.players.length === 1
                ? "Just you so far"
                : `${q.players.length} players are in`}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            <AnimatePresence>
              {q.players.map((p, i) => (
                <motion.li key={`${p.name}${i}`} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="rounded-full bg-wash px-5 py-2.5 font-semibold">
                  {p.name}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <div className="mt-10">
            {q.host ? (
              <div className="grid gap-2">
                <div>
                  <Button size="lg" disabled={busy || q.players.length === 0} onClick={() => void act("nextQuestion", { turn: -1 })}>
                    Start the quiz
                  </Button>
                </div>
                <p className="text-[14px] text-ink-2">
                  {q.players.length === 0
                    ? "Waiting for at least one player to join before starting."
                    : "You are hosting this round. Hosts moderate and do not compete for points."}
                </p>
              </div>
            ) : (
              <Thinking label="Waiting for the quiz to start" />
            )}
          </div>
        </>
      ) : (
        q.ask && (
          <motion.div key={q.turn} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} className="pb-32">
            <Clock left={q.left} shown={q.shown} />
            <p className="mt-4 mb-3 text-[15px] text-ink-2">
              Question {q.turn + 1} of {q.total}. {q.answered} of {q.players.length} answered
            </p>
            <StudyText text={q.ask.prompt} className="text-[21px] leading-snug font-medium" />
            <div className="mt-6 grid gap-2.5" role="group" aria-label="Answers">
              {q.ask.options.map((o, i) => {
                const right = q.shown && q.ask?.answer === i;
                const miss = q.shown && chosen === i && !right;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={chosen === i}
                    disabled={chosen !== null || q.shown}
                    onClick={() => {
                      tap();
                      setPicked({ turn: q.turn, i });
                      void act("answerQuiz", { turn: q.turn, chosen: i });
                    }}
                    className={`press flex min-h-15 items-center gap-4 rounded-2xl border-2 px-4 py-3 text-left text-[17px] ${right ? "border-yes bg-yes-wash" : miss ? "border-no bg-no-wash" : chosen === i ? "border-ink bg-wash" : "border-line"}`}
                  >
                    <span className="w-4 shrink-0 font-display font-semibold text-ink-2">{"ABCD"[i]}</span>
                    <StudyText text={o} className="min-w-0 flex-1" />
                    {right && <Check className="size-5 shrink-0 text-yes" aria-label="Correct answer" />}
                    {miss && <X className="size-5 shrink-0 text-no" aria-label="Your answer" />}
                  </button>
                );
              })}
            </div>
            <div aria-live="polite">
              {q.shown ? (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
                  {q.host ? (
                    <p className="font-display text-[24px] font-semibold">Round complete</p>
                  ) : (
                    <p className={`font-display text-[24px] font-semibold ${q.gained ? "text-yes" : "text-no"}`}>
                      {q.gained ? `Correct. ${q.gained} points` : chosen === null ? "Time ran out" : "Not quite"}
                    </p>
                  )}
                  {q.ask.explanation && <StudyText text={q.ask.explanation} className="mt-1.5 text-ink-2" />}
                  <Board q={q} top={5} />
                </motion.div>
              ) : q.host ? (
                <p className="mt-6 text-ink-2">Hosting — waiting for players to answer.</p>
              ) : (
                chosen !== null && <p className="mt-6 text-ink-2">Your answer is in. Waiting for the others.</p>
              )}
            </div>
            {q.shown && (
              <div className="safe-bottom fixed inset-x-0 bottom-0 border-t border-line bg-bg pt-3">
                <div className="mx-auto max-w-2xl px-5">
                  {q.host ? (
                    <Button size="lg" className="w-full" disabled={busy} onClick={() => void act("nextQuestion", { turn: q.turn })}>
                      {lastOne ? "See who won" : "Next question"}
                    </Button>
                  ) : (
                    <p className="py-3 text-center text-ink-2">{lastOne ? "The results are next" : "The next question is coming"}</p>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )
      )}
    </FocusScreen>
  );
}

/** Runs down smoothly between answers from the server, and never past what the server says. */
function Clock({ left, shown }: { left: number; shown: boolean }) {
  const [now, setNow] = useState(left);
  useEffect(() => {
    const end = Date.now() + left;
    const step = () => setNow(Math.max(0, end - Date.now()));
    step();
    const timer = setInterval(step, 200);
    return () => clearInterval(timer);
  }, [left]);
  const at = shown ? 0 : now;
  return (
    <div className="flex items-center gap-3">
      <div aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-press">
        <div className="h-full origin-left rounded-full bg-gold transition-transform duration-200 ease-linear" style={{ transform: `scaleX(${at / (SECONDS * 1000)})` }} />
      </div>
      <span role="timer" className="w-8 text-right font-display text-[20px] font-semibold tabular-nums">
        {Math.ceil(at / 1000)}
      </span>
    </div>
  );
}

function Board({ q, top }: { q: LiveQuiz; top: number }) {
  return (
    <ol className="mt-7 grid gap-1.5" aria-label="Scores">
      {q.players.slice(0, top).map((p, i) => (
        <motion.li layout key={`${p.name}${i}`} className={`flex items-center gap-4 rounded-2xl px-4 py-3 ${p.me ? "bg-ink text-bg" : "bg-wash"}`}>
          <span className="w-5 font-display font-semibold tabular-nums">{i + 1}</span>
          <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
          <span className="font-display font-semibold tabular-nums">{p.score}</span>
        </motion.li>
      ))}
    </ol>
  );
}

function Result({ q }: { q: LiveQuiz }) {
  const place = q.players.findIndex((p) => p.me) + 1;
  useEffect(() => settle(), []);
  return (
    <div className="pb-16">
      <Trophy className="size-14" />
      <h2 className="mt-4 text-[38px]">
        {q.host || place === 0
          ? "Final standings"
          : q.players.length === 1
            ? "Quiz done"
            : place === 1
              ? "You won"
              : `You came ${place}${["th", "st", "nd", "rd"][place % 100 > 10 && place % 100 < 14 ? 0 : place % 10] ?? "th"}`}
      </h2>
      <Board q={q} top={60} />
      <div className="mt-8 flex flex-wrap gap-2">
        <LinkButton href="/app/quiz" size="lg">
          Play another
        </LinkButton>
        <LinkButton href="/app/practice" look="soft" size="lg">
          Done
        </LinkButton>
      </div>
    </div>
  );
}
