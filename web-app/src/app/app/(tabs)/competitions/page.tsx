"use client";
import { useState } from "react";
import { useProfile, useSession } from "@/lib/session";
import { call, useLive, type Home } from "@/lib/together";
import { problemText } from "@/lib/tutor";
import { Emblem } from "@/components/learning-profile";
import { Segments } from "@/components/segments";
import { Button, LinkButton, SelectField, Problem, Thinking } from "@/components/ui";
import { Trophy, Flame, Sun, Bulb } from "@/components/icons";

type Track = "maths" | "science";
type Row = { alias: string; icon: number; xp: number; me: boolean };
type Arena = {
  week: string;
  month: string;
  enabled: boolean;
  alias: string;
  school: string;
  region: string;
  xp: number;
  questions: { prompt: string; options: string[]; answer: number | null }[];
  runs: { subject: Track; first: number; best: number; tries: number; xp: number }[];
  leaders: Row[];
  schools: { school: string; xp: number; players: number }[];
  champions: string[];
};
const tracks = { maths: "Mathematics", science: "Science" };
const scopes = { world: "Worldwide", school: "School", region: "Region", class: "Class", teams: "Inter-school" };

export default function Competitions() {
  const { accounts, session } = useSession();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-3xl sm:text-4xl">Competition centre</h1>
      {!accounts || session?.provider === "guest" ? (
        <div className="study-panel">
          <p>Sign in to take weekly challenges and track your results.</p>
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
  const [subject, select] = useState<Track>("maths"),
    [period, time] = useState<"week" | "month">("week");
  const [scope, choose] = useState("world"),
    [group, pick] = useState("");
  const { school } = useProfile();
  const home = useLive<Home>("home", {}, 60000, scope === "class");
  const classes = home.data?.groups.filter((g) => g.teacher) ?? [];
  const classId = group || classes[0]?.id || "";
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [playing, play] = useState(false),
    [result, setResult] = useState<number | null>(null);
  const [answers, set] = useState<number[]>([]);
  const { data, problem, refresh } = useLive<Arena>(
    "arena",
    { scope: scope === "class" && !classId ? "world" : scope, group: classId, subject, monthly: period === "month" },
    60000,
  );
  async function send(action: string, payload: object) {
    wait(true);
    warn("");
    try {
      const score = await call<number>(action, payload);
      if (action === "compete") {
        setResult(score);
        play(false);
        set([]);
      }
      await refresh();
    } catch (e) {
      warn(problemText(e));
    } finally {
      wait(false);
    }
  }
  if (!data || problem)
    return problem ? (
      <Problem text={problem} onRetry={() => void refresh()} />
    ) : (
      <Thinking label="Getting this week’s events" />
    );
  const run = data.runs.find((r) => r.subject === subject);
  const weekTotal = data.runs.reduce((n, r) => n + r.xp, 0);
  const inClass = scope === "class";
  const noClass = inClass && !classId;
  const entries =
    scope === "teams"
      ? data.schools.map((s, i) => ({ alias: s.school, icon: i % 6, xp: s.xp, me: s.school === data.school }))
      : noClass
        ? []
        : data.leaders;
  const badges = [
    { icon: Sun, label: "Showed up", won: data.runs.length > 0 },
    { icon: Flame, label: "Personal best", won: data.runs.some((r) => r.best > r.first) },
    { icon: Bulb, label: "All-rounder", won: data.runs.length === 2 },
    { icon: Trophy, label: "Perfect five", won: data.runs.some((r) => r.best === 5) },
  ];
  return (
    <div className="grid gap-6">
      <section className="academic-hero">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm">Week of {data.week} · UTC</p>
            <h2 className="mt-2 text-3xl">{weekTotal} challenge XP</h2>
          </div>
          <Trophy className="size-14" />
        </div>
        <p className="mt-4 max-w-lg text-sm">
          Earn 20 XP for finishing, 4 per correct answer on your best round and 10 more for a perfect first round or
          improving on your second try.
        </p>
      </section>
      <section className="study-panel">
        <Segments
          label="Weekly challenge"
          value={subject}
          options={[
            { id: "maths", name: "Maths" },
            { id: "science", name: "Science" },
          ]}
          onChange={(id) => {
            if (id !== subject && !busy) {
              select(id);
              play(false);
              setResult(null);
              set([]);
              warn("");
            }
          }}
        />
        <div className="mt-5 flex items-center justify-between gap-2">
          <h2 className="text-2xl">{tracks[subject]}</h2>
          <strong>{run ? run.best + "/5 best" : "5 questions"}</strong>
        </div>
        <p className="my-3 text-sm text-ink-2">
          {run
            ? run.xp + " XP · " + run.tries + " of 2 rounds played"
            : "Compete on the same questions as schools across Ghana and beyond."}
        </p>
        {result !== null && (
          <p className="my-3 rounded-2xl bg-gold-wash p-4 font-semibold" role="status">
            Last round · {result}/5 {run && run.best > run.first ? " · Improvement bonus +10 XP" : ""}
          </p>
        )}
        {error && <Problem text={error} />}
        {playing || run?.tries === 2 ? (
          <form
            className="grid gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              void send("compete", { week: data.week, subject, answers, attempt: run?.tries ?? 0 });
            }}
          >
            {data.questions.map((q, i) => (
              <fieldset key={q.prompt} disabled={busy || run?.tries === 2}>
                <legend className="mb-2 font-semibold">
                  {i + 1}. {q.prompt}
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {q.options.map((o, j) => (
                    <label
                      key={j}
                      className={
                        "flex min-h-12 cursor-pointer items-center gap-2 rounded-xl p-3 text-sm " +
                        (q.answer === j ? "bg-yes-wash text-yes" : answers[i] === j ? "bg-ink text-bg" : "bg-wash")
                      }
                    >
                      {q.answer === null ? (
                        <input
                          type="radio"
                          required
                          name={"q" + i}
                          checked={answers[i] === j}
                          onChange={() => {
                            const next = answers.slice();
                            next[i] = j;
                            set(next);
                          }}
                        />
                      ) : q.answer === j ? (
                        "✓ "
                      ) : (
                        ""
                      )}
                      {o}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            {run?.tries !== 2 && (
              <Button type="submit" disabled={busy}>
                Score round
              </Button>
            )}
          </form>
        ) : (
          <Button disabled={busy} onClick={() => play(true)}>
            {run ? "Try to improve" : "Start challenge"}
          </Button>
        )}
      </section>
      <section>
        <h2 className="text-xl">This week’s badges</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {badges.map(({ icon: Icon, label, won }) => (
            <div key={label} className={"rounded-2xl p-4 text-sm " + (won ? "bg-gold-wash" : "bg-wash text-ink-2")}>
              <Icon className={"mb-2 size-8 " + (won ? "" : "grayscale")} />
              <b>{label}</b>
              <p className="text-xs">{won ? "Earned" : "Locked"}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="grid gap-4">
        <h2 className="text-2xl">Leaderboards</h2>
        <div className="study-panel">
          <p className="mb-3 text-sm">
            {data.enabled
              ? "You compete as " +
                data.alias +
                ". " +
                (data.school ? data.school + " · " + data.region : "No matching school in the directory.")
              : "Play privately or opt in to share a generated alias and challenge XP. Your profile school determines your team and region. Class members can compare scores. Grades stay private."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              look={data.enabled ? "soft" : "solid"}
              disabled={busy}
              onClick={() => send("contestSettings", { visible: !data.enabled, school: data.enabled ? "" : school })}
            >
              {data.enabled ? "Leave rankings" : "Join rankings"}
            </Button>
            {data.enabled && school && school !== data.school && (
              <Button look="soft" disabled={busy} onClick={() => send("contestSettings", { visible: true, school })}>
                Update school
              </Button>
            )}
          </div>
        </div>
        <Segments
          label="Ranking period"
          value={period}
          onChange={time}
          options={[
            { id: "week", name: "This week" },
            { id: "month", name: "This month" },
          ]}
        />
        {data.enabled && (
          <p className="text-sm font-semibold">
            Your ranked XP this {period} · {data.xp}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {Object.entries(scopes).map(([s, label]) => (
            <button
              key={s}
              aria-pressed={scope === s}
              className="rounded-full bg-wash px-4 py-3 text-sm font-semibold aria-pressed:bg-ink aria-pressed:text-bg"
              onClick={() => choose(s)}
            >
              {label}
            </button>
          ))}
        </div>
        {inClass && classes.length > 0 && (
          <SelectField label="Your class" value={classId} onChange={(e) => pick(e.target.value)}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
        )}
        {scope === "teams" && (
          <p className="text-sm text-ink-2">Schools compete on combined challenge XP from opted-in players.</p>
        )}
        {scope === "school" && data.school && <strong>{data.school}</strong>}
        {scope === "region" && data.region && <strong>{data.region}</strong>}
        {entries.length ? (
          <Standings rows={entries} />
        ) : (
          <div className="study-panel">
            {noClass
              ? home.problem || "Join a teacher’s class to see classmates."
              : (scope === "school" || scope === "region") && !data.school
                ? "Choose a listed school in your profile and join rankings."
                : "No public results for this period yet."}
          </div>
        )}
        <h3 className="text-lg">Worldwide subject champions</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {data.champions.map((alias, i) => (
            <div key={i} className="rounded-2xl bg-gold-wash p-4">
              <Trophy className="mb-2 size-6" />
              <p className="text-sm">{i ? "Science" : "Maths"}</p>
              <b>{alias || "Open"}</b>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
function Standings({ rows }: { rows: Row[] }) {
  const [all, expand] = useState(false);
  const rank = (r: Row) => rows.findIndex((x) => x.xp === r.xp) + 1;
  return (
    <div className="study-panel">
      <div className="flex items-end justify-center gap-2">
        {[1, 0, 2].map((i) => {
          const r = rows[i];
          if (!r) return null;
          return (
            <div key={i} className="min-w-0 flex-1 text-center">
              <Emblem icon={r.icon} />
              <p className="my-1 text-sm font-semibold wrap-anywhere">
                {r.alias}
                {r.me ? " (you)" : ""}
              </p>
              <p className="mb-2 text-xs">{r.xp} XP</p>
              <div
                className="grid place-items-center rounded-t-2xl text-3xl font-bold text-[#173D70]"
                style={{ height: [102, 76, 56][i], background: ["#F5B942", "#dae9fb", "#e9b38a"][rank(r) - 1] }}
              >
                {rank(r)}
              </div>
            </div>
          );
        })}
      </div>
      {rows.slice(3, all ? undefined : 10).map((r, i) => (
        <div key={i} className="flex items-center gap-2 border-t border-line py-3 text-sm">
          <b className="w-6">{rank(r)}</b>
          <Emblem icon={r.icon} />
          <span className="flex-1">
            {r.alias}
            {r.me ? " (you)" : ""}
          </span>
          <b>{r.xp} XP</b>
        </div>
      ))}
      {rows.length > 10 && (
        <Button look="plain" onClick={() => expand(!all)}>
          {all ? "Show less" : "Show more"}
        </Button>
      )}
    </div>
  );
}
