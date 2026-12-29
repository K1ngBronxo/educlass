"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { addDays, addMonths, dateOf, monthOf, monthsBetween, sameDayIn, weeksOf } from "@/lib/calendar";
import { dayKey, daysBetween } from "@/lib/path";
import { tap, tick } from "@/lib/sound";
import { ArrowLeft, ArrowRight, Calendar, ChevronDown } from "./icons";
import { Button, IconButton, Sheet } from "./ui";

const AHEAD = 36; // months: a full SHS course
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const write = (key: string, how: Intl.DateTimeFormatOptions) => dateOf(key).toLocaleDateString("en-GB", how);
export const longDate = (key: string) => write(key, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const daysAway = (n: number) => (n === 0 ? "Today" : n === 1 ? "1 day to go" : `${n} days to go`);

const never = () => () => {};
/** Pages are built ahead of time, so today is only known once the page is open. */
const useToday = () => useSyncExternalStore(never, () => dayKey(), () => "");

type Props = { value: string; onChange: (day: string) => void; count?: boolean };

export function DatePicker(props: Props) {
  const today = useToday();
  return <div className="@container min-h-[440px] text-left @xl:min-h-80">{today && <Picker {...props} today={today} />}</div>;
}

function Picker({ value, onChange, count = true, today }: Props & { today: string }) {
  const reduced = useReducedMotion() ?? false;
  const first = monthOf(today);
  const last = addMonths(first, AHEAD);
  const end = addDays(`${addMonths(last, 1)}-01`, -1);
  const chosen = value >= today && value <= end ? value : "";
  const [month, setMonth] = useState(() => monthOf(chosen || today));
  const [cursor, setCursor] = useState(chosen || today);
  const [way, setWay] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const follow = useRef(false);
  const swiped = useRef(false);

  const yearAt = Math.floor(monthsBetween(first, month) / 12) * 12;
  const yearFrom = addMonths(first, yearAt);
  const spot = monthsBetween(yearFrom, month);
  // Zooming grows out of, and shrinks back into, the month's own place in the year.
  const origin = `${((spot % 3) + 0.5) * 33.3}% ${(Math.floor(spot / 3) + 0.5) * 25}%`;

  const show = (to: string) => {
    const m = to < first ? first : to > last ? last : to;
    if (m === month) return;
    tick(true);
    setWay(m > month ? 1 : -1);
    setMonth(m);
    if (monthOf(cursor) !== m) setCursor(chosen && monthOf(chosen) === m ? chosen : m === first ? today : `${m}-01`);
  };
  const step = (by: number) => show(addMonths(month, by * (zoomed ? 12 : 1)));
  const pick = (day: string) => {
    if (swiped.current) return;
    tap();
    setCursor(day);
    onChange(day);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const weekday = (dateOf(cursor).getDay() + 6) % 7;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      Home: () => addDays(cursor, -weekday),
      End: () => addDays(cursor, 6 - weekday),
      PageUp: () => sameDayIn(cursor, -1),
      PageDown: () => sameDayIn(cursor, 1),
    };
    const to = moves[e.key]?.();
    if (!to) return;
    e.preventDefault();
    const day = to < today ? today : to > end ? end : to;
    tick();
    follow.current = true;
    setCursor(day);
    if (monthOf(day) !== month) {
      setWay(day > cursor ? 1 : -1);
      setMonth(monthOf(day));
    }
  };
  useEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus({ preventScroll: true });
  }, [cursor]);

  const title = zoomed
    ? `${write(yearFrom, { month: "short", year: "numeric" })} to ${write(addMonths(yearFrom, 11), { month: "short", year: "numeric" })}`
    : write(month, { month: "long", year: "numeric" });
  const canBack = zoomed ? yearAt > 0 : month > first;
  const canGo = zoomed ? yearAt + 12 < AHEAD : month < last;
  const spring = reduced ? { duration: 0 } : ({ type: "spring", stiffness: 320, damping: 34 } as const);

  return (
    <div className="grid gap-5 @xl:grid-cols-[13rem_1fr] @xl:gap-12">
      <div className="flex items-center gap-5 @xl:flex-col @xl:items-start @xl:gap-6">
        <TearOff day={chosen || today} className="w-23 shrink-0 @xl:w-full" />
        <p aria-live="polite" className="min-w-0">
          <span className="block font-display text-[22px] leading-tight font-semibold tracking-[-0.015em]">
            {!chosen ? "Tap the day of the exam" : count ? daysAway(daysBetween(today, chosen)) : longDate(chosen)}
          </span>
          {(!chosen || count) && <span className="mt-1 block text-[15px] text-ink-2">{chosen ? longDate(chosen) : `Today is ${write(today, { weekday: "long", day: "numeric", month: "long" })}`}</span>}
        </p>
      </div>

      <div className="min-w-0">
        <div className="mb-1 flex items-center">
          <button
            type="button"
            aria-expanded={zoomed}
            aria-label={`${title}. ${zoomed ? "Back to the month" : "See the whole year"}`}
            onClick={() => {
              tap();
              setZoomed(!zoomed);
            }}
            className="press -ml-3 flex min-h-11 items-center gap-2 rounded-full px-3 font-display text-[19px] font-semibold hover:bg-wash"
          >
            {title}
            <ChevronDown className={`size-4 transition-transform duration-300 ease-out ${zoomed ? "rotate-180" : ""}`} />
          </button>
          <span className="-mr-2 ml-auto flex">
            <IconButton label={zoomed ? "Earlier year" : "Earlier month"} disabled={!canBack} onClick={() => step(-1)}>
              <ArrowLeft className="size-5" />
            </IconButton>
            <IconButton label={zoomed ? "Later year" : "Later month"} disabled={!canGo} onClick={() => step(1)}>
              <ArrowRight className="size-5" />
            </IconButton>
          </span>
        </div>

        <div ref={grid} className="relative h-67 overflow-hidden">
          <AnimatePresence initial={false} custom={{ way, origin }}>
            {zoomed ? (
              <motion.div
                key="year"
                className="absolute inset-0"
                initial={{ opacity: 0, scale: reduced ? 1 : 2.4 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduced ? 1 : 2.4, pointerEvents: "none" }}
                transition={spring}
                style={{ transformOrigin: origin }}
              >
                <div className="grid h-full grid-cols-3 grid-rows-4">
                  {Array.from({ length: 12 }, (_, i) => addMonths(yearFrom, i)).map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-label={write(m, { month: "long", year: "numeric" })}
                      onClick={() => {
                        show(m);
                        setZoomed(false);
                      }}
                      className="press flex items-center gap-2.5 rounded-2xl px-2 text-left hover:bg-wash"
                    >
                      <Dots month={m} today={today} exam={chosen} />
                      <span className={`text-[15px] ${m === monthOf(chosen) ? "font-semibold text-ink" : "text-ink-2"}`}>{write(m, { month: "short" })}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={month}
                custom={{ way, origin }}
                variants={{
                  from: ({ way }: { way: number }) => (reduced ? { opacity: 0 } : { x: `${way * 100}%`, opacity: 0 }),
                  here: { x: 0, opacity: 1 },
                  gone: ({ way }: { way: number }) => (reduced ? { opacity: 0, pointerEvents: "none" as const } : { x: `${way * -100}%`, opacity: 0, pointerEvents: "none" as const }),
                }}
                initial="from"
                animate="here"
                exit="gone"
                transition={spring}
                drag={reduced ? false : "x"}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.35}
                dragMomentum={false}
                onPointerDownCapture={() => (swiped.current = false)}
                onDragStart={() => (swiped.current = true)}
                onDragEnd={(_, info) => {
                  const throwTo = info.offset.x + info.velocity.x * 0.15;
                  if (Math.abs(throwTo) > 60) step(throwTo < 0 ? 1 : -1);
                }}
                className="absolute inset-0"
              >
                <Month month={month} today={today} exam={chosen} cursor={cursor} end={end} onPick={pick} onKeyDown={onKeyDown} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Month({ month, today, exam, cursor, end, onPick, onKeyDown }: { month: string; today: string; exam: string; cursor: string; end: string; onPick: (day: string) => void; onKeyDown: (e: React.KeyboardEvent) => void }) {
  const id = useId();
  const start = today > `${month}-01` ? today : `${month}-01`;
  return (
    <div role="grid" aria-label={write(month, { month: "long", year: "numeric" })} onKeyDown={onKeyDown} className="select-none">
      <div role="row" className="grid h-7 grid-cols-7 text-center text-[13px] text-ink-3">
        {WEEKDAYS.map((d) => (
          <span key={d} role="columnheader" aria-label={d}>
            {d.slice(0, 1)}
          </span>
        ))}
      </div>
      {weeksOf(month).map((week, w) => (
        <div key={w} role="row" className="grid h-10 grid-cols-7">
          {week.map((day, i) => {
            if (!day) return <span key={i} role="gridcell" />;
            const on = day === exam;
            const past = day < today;
            const trail = exam !== "" && !past && day <= exam;
            const opens = day === today || i === 0 || !week[i - 1];
            const closes = on || i === 6 || !week[i + 1];
            return (
              <div key={day} role="gridcell" aria-selected={on} className="relative grid place-items-center">
                {trail && (
                  <span
                    key={exam}
                    aria-hidden="true"
                    className={`trail absolute inset-x-0 inset-y-0.5 bg-gold-wash ${opens ? "rounded-l-full" : ""} ${closes ? "rounded-r-full" : ""}`}
                    style={{ animationDelay: `${daysBetween(start, day) * 14}ms` }}
                  />
                )}
                {on && <motion.span layoutId={id} aria-hidden="true" transition={{ type: "spring", stiffness: 420, damping: 34 }} className="absolute size-10 rounded-full bg-ink ring-2 ring-gold ring-inset" />}
                <button
                  type="button"
                  data-day={day}
                  disabled={past || day > end}
                  tabIndex={day === cursor ? 0 : -1}
                  aria-label={`${longDate(day)}${day === today ? ", today" : ""}`}
                  aria-current={day === today ? "date" : undefined}
                  onClick={() => onPick(day)}
                  className={`relative grid h-10 w-full max-w-11 place-items-center rounded-full text-[17px] tabular-nums transition-colors duration-150 disabled:text-ink-3 disabled:opacity-60 ${on ? "font-semibold text-bg" : "enabled:hover:bg-press"} ${day === today ? "font-semibold" : ""}`}
                >
                  {dateOf(day).getDate()}
                  {day === today && <span aria-hidden="true" className={`absolute bottom-1 size-1 rounded-full ${on ? "bg-bg" : "bg-ink"}`} />}
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** A month seen from far away: one dot a day, gold for the days there are to study. */
function Dots({ month, today, exam }: { month: string; today: string; exam: string }) {
  return (
    <svg viewBox="0 0 42 36" className="w-12 shrink-0" aria-hidden="true">
      {weeksOf(month).flatMap((week, y) =>
        week.map((day, x) => {
          if (!day) return null;
          const on = day === exam;
          const study = exam !== "" && day >= today && day < exam;
          return <circle key={day} cx={x * 6 + 3} cy={y * 6 + 3} r={on ? 3 : 2} fill={on ? "var(--ink)" : study ? "var(--gold)" : "var(--edge)"} opacity={on || study ? 1 : day < today ? 0.25 : 0.55} />;
        }),
      )}
    </svg>
  );
}

/** A desk calendar. Going forward tears the page off; going back lays one down again. */
function TearOff({ day, className }: { day: string; className: string }) {
  const reduced = useReducedMotion() ?? false;
  const [shown, setShown] = useState({ day, on: true });
  if (shown.day !== day) setShown({ day, on: day > shown.day });
  const up = { y: "-46%", rotateX: 64, rotateZ: -9, opacity: 0 };
  return (
    <div aria-hidden="true" className={`@container [perspective:700px] ${className}`}>
      <div className="relative aspect-[8/9]">
        <span className="absolute inset-x-[7%] -bottom-[5%] h-1/2 rounded-[9cqw] border border-line bg-bg" />
        <span className="absolute inset-x-[3.5%] -bottom-[2.5%] h-1/2 rounded-[9cqw] border border-line bg-bg" />
        <AnimatePresence initial={false} custom={shown.on}>
          <motion.div
            key={day}
            custom={shown.on}
            variants={{
              from: (on: boolean) => (reduced || on ? { opacity: reduced ? 0 : 1, zIndex: 1 } : { ...up, zIndex: 3 }),
              here: { y: 0, rotateX: 0, rotateZ: 0, opacity: 1, zIndex: 2 },
              gone: (on: boolean) => (reduced || !on ? { opacity: 0, zIndex: 1 } : { ...up, zIndex: 3 }),
            }}
            initial="from"
            animate="here"
            exit="gone"
            // The page stays solid while it lifts, and only fades once it is clear of the one below.
            transition={reduced ? { duration: 0 } : { duration: 0.55, ease: [0.5, 0, 0.2, 1], opacity: { duration: 0.18, delay: shown.on ? 0.34 : 0 }, zIndex: { duration: 0 } }}
            className="absolute inset-0 flex origin-top flex-col overflow-hidden rounded-[9cqw] border border-edge bg-bg text-center"
          >
            <span className="grid h-[23%] place-items-center bg-ink font-display text-[max(10.5cqw,13px)] leading-none font-semibold text-bg">{write(day, { month: "long" })}</span>
            <span className="grid flex-1 place-items-center">
              <span>
                <span className="block font-display text-[47cqw] leading-[0.9] font-semibold tracking-[-0.05em] tabular-nums">{dateOf(day).getDate()}</span>
                <span className="mt-[3cqw] block text-[max(8.5cqw,12px)] leading-none text-ink-2">{write(day, { weekday: "long" })}</span>
              </span>
            </span>
            <svg viewBox="0 0 10 10" className="absolute -right-px -bottom-px w-[13cqw]">
              <path d="M10 0V10H0Z" fill="var(--bg)" />
              <path d="M10 0L0 10V3a3 3 0 0 1 3-3Z" fill="var(--gold)" stroke="var(--ink)" strokeWidth=".6" strokeLinejoin="round" />
            </svg>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Choosing happens in a sheet, and nothing changes until it is confirmed. */
export function DateSheet({ open, onClose, value, onChange, title, clear }: { open: boolean; onClose: () => void; value: string; onChange: (day: string) => void; title: string; clear?: string }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <Draft
        value={value}
        clear={clear}
        onDone={(day) => {
          onChange(day);
          onClose();
        }}
      />
    </Sheet>
  );
}

function Draft({ value, clear, onDone }: { value: string; clear?: string; onDone: (day: string) => void }) {
  const [day, setDay] = useState(value >= dayKey() ? value : "");
  return (
    <>
      <DatePicker value={day} onChange={setDay} />
      <div className="mt-4 grid gap-1">
        <Button size="lg" disabled={!day} onClick={() => onDone(day)}>
          {day ? `Use ${write(day, { day: "numeric", month: "long" })}` : "Pick a day"}
        </Button>
        {clear && value && (
          <Button look="plain" onClick={() => onDone("")}>
            {clear}
          </Button>
        )}
      </div>
    </>
  );
}

/** A form field that opens the calendar. */
export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (day: string) => void }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="min-w-0">
      <span id={id} className="mb-1.5 block text-[15px] font-medium">
        {label}
      </span>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-labelledby={`${id} ${id}v`}
        onClick={() => setOpen(true)}
        className="press flex h-13 w-full items-center gap-3 rounded-2xl border border-edge bg-bg px-4 text-left text-[17px] hover:bg-wash"
      >
        <Calendar className="size-6 shrink-0" />
        <span id={`${id}v`} className={value ? "" : "text-ink-3"}>
          {value ? write(value, { weekday: "short", day: "numeric", month: "long", year: "numeric" }) : "Not set"}
        </span>
      </button>
      <DateSheet open={open} onClose={() => setOpen(false)} value={value} onChange={onChange} title={label} clear="I do not know yet" />
    </div>
  );
}
