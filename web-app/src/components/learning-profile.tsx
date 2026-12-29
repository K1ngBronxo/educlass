"use client";
import Link from "next/link";
import { useState } from "react";
import { useStudyPath } from "@/lib/hooks";
import { dayKey } from "@/lib/path";
import { useAll } from "@/lib/vault";
import { subjectById } from "@/lib/subjects";
import { useProfile } from "@/lib/session";
import { AvatarBuilder, MyFace } from "./avatar";
import { ArrowRight, Trophy } from "./icons";
import { Sheet } from "./ui";

export function ProfileSummary({ edit }: { edit: () => void }) {
  const p = useProfile(),
    { streak, byDay, now } = useStudyPath();
  const attempts = useAll("attempt");
  const correct = attempts.filter((a) => a.chosen === a.answer).length;
  const xp = attempts.length * 5 + correct * 5;
  const [open, show] = useState(false);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - 6 + i);
    return {
      day: d.toLocaleDateString("en-GB", { weekday: "short" }),
      min: Math.floor((byDay[dayKey(d)]?.seconds || 0) / 60),
    };
  });
  return (
    <section>
      <div className="academic-hero">
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" className="press grid justify-items-center" onClick={() => show(true)}>
            <MyFace className="size-24" />
            <span className="mt-1.5 text-[14px] underline underline-offset-4">Change avatar</span>
          </button>
          <div className="min-w-36 flex-1">
            <h1 className="text-3xl wrap-anywhere">{p.name}</h1>
            <p className="mt-1 text-sm">{[p.form, p.programme, p.school].filter(Boolean).join(" · ")}</p>
            <button className="mt-2 text-sm underline" onClick={edit}>
              Edit your details
            </button>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-4 gap-1 text-center">
          {[
            [Math.floor(xp / 250) + 1, "Level"],
            [xp, "Study XP"],
            [correct, "Correct"],
            [streak, "Day streak"],
          ].map(([n, t]) => (
            <div key={t}>
              <b className="block text-xl">{n}</b>
              <span className="text-xs">{t}</span>
            </div>
          ))}
        </div>
        <div className="my-3 h-2 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-gold" style={{ width: (xp % 250) / 2.5 + "%" }} />
        </div>
        <p className="text-xs">{250 - (xp % 250)} XP to your next level · 5 per answer, 5 more if correct</p>
      </div>
      <Sheet open={open} onClose={() => show(false)} title="Your avatar">
        <AvatarBuilder onDone={() => show(false)} />
      </Sheet>
      <div className="study-panel mt-5">
        <h2 className="text-xl">Your last seven days</h2>
        <p className="text-sm text-ink-2">Minutes studied</p>
        <div className="mt-4 flex items-end gap-2">
          {days.map((d) => (
            <div key={d.day} className="flex-1 text-center text-xs">
              {d.min}
              <div
                className="mx-auto my-1 max-w-7 rounded-lg"
                style={{
                  height: 4 + (d.min / Math.max(1, ...days.map((x) => x.min))) * 68,
                  background: d.min ? "var(--accent)" : "var(--press)",
                }}
              />
              {d.day}
            </div>
          ))}
        </div>
      </div>
      <ArenaLink />
    </section>
  );
}
export function ArenaLink() {
  return (
    <Link
      href="/app/competitions"
      className="press mt-5 flex items-center gap-3 rounded-3xl border border-line bg-linear-to-br from-gold-wash to-wash p-5"
    >
      <Trophy className="size-9 shrink-0" />
      <span className="flex-1">
        <strong className="block text-lg">Competition centre</strong>
        <span className="text-sm text-ink-2">Weekly challenges, badges and rankings</span>
      </span>
      <ArrowRight className="size-5" />
    </Link>
  );
}

export function ProgressCards() {
  const topics = useAll("topic"),
    attempts = useAll("attempt");
  const percent = (rows: typeof attempts) =>
    Math.round((100 * rows.filter((a) => a.answer === a.chosen).length) / rows.length);
  const subjects = [...new Set(topics.map((t) => t.subjectId))];
  if (!attempts.length) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-2xl">Where to focus</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {subjects.map((s) => {
          const mine = topics.filter((t) => t.subjectId === s);
          const ids = new Set(mine.map((t) => t.id));
          const rows = attempts
            .filter((a) => ids.has(a.topicId))
            .sort((a, b) => b.at - a.at)
            .slice(0, 30);
          if (!rows.length) return null;
          const score = percent(rows);
          const n = Math.floor(rows.length / 2);
          const trend = n >= 5 ? percent(rows.slice(0, n)) - percent(rows.slice(n, n * 2)) : null;
          const topicsByScore = mine
            .flatMap((t) => {
              const qs = rows.filter((a) => a.topicId === t.id);
              return qs.length ? [{ ...t, score: percent(qs) }] : [];
            })
            .sort((a, b) => a.score - b.score);
          return (
            <article key={s} className="study-panel flex flex-col gap-3">
              <div className="flex justify-between gap-2">
                <h3 className="text-xl">{subjectById(s).name}</h3>
                <strong className="text-xl">{score}%</strong>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-press">
                <div className={score >= 70 ? "h-full bg-yes" : "h-full bg-gold"} style={{ width: score + "%" }} />
              </div>
              <p className="text-sm text-ink-2">
                Last {rows.length} answers ·{" "}
                {trend === null
                  ? "Trend after 10 answers"
                  : trend === 0
                    ? "Steady"
                    : (trend > 0 ? "Up " : "Down ") + Math.abs(trend) + " points"}
              </p>
              <div className="flex flex-wrap gap-1">
                {topicsByScore
                  .filter((t) => t.score < 70)
                  .slice(0, 3)
                  .map((t) => (
                    <Link
                      className="rounded-xl bg-wash px-3 py-2 text-sm"
                      key={t.id}
                      href={"/app/learn/" + t.id + "?check=1"}
                    >
                      {t.title} · {t.score}%
                    </Link>
                  ))}
              </div>
              <Link className="mt-auto font-semibold underline" href={"/app/learn/" + topicsByScore[0].id + "?check=1"}>
                Practise {topicsByScore[0].title} ↗
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
