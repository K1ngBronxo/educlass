"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useProfile } from "@/lib/session";
import { useAll } from "@/lib/vault";
import { dayKey, daysBetween } from "@/lib/path";
import { CORE, offeredSubjects, subjectById } from "@/lib/subjects";
import { circuit } from "@/lib/studio";
import {
  buildDefaultSlots,
  CUTOFF_DISCLAIMER,
  estimateSubjectGrades,
  GHANA_PROGRAMMES,
  matchProgramme,
  overallAggregate,
  TRACKS,
  WAEC_GRADES,
  type GradeSlot,
  type TrackKind,
} from "@/lib/cutoffs";
import { ArrowRight } from "@/components/icons";
import { Button, SelectField, Field } from "../ui";
import { useAI, Save } from "./shared";
import { saveAs } from "@/lib/report";

const STATUS_RANK = { on_track: 0, close: 1, stretch: 2, incomplete: 3 } as const;

export function Careers() {
  const router = useRouter();
  const p = useProfile();
  const topics = useAll("topic");
  const attempts = useAll("attempt");
  const papers = useAll("paper");
  const ai = useAI("careers");

  const [slots, setSlots] = useState<GradeSlot[]>(() => buildDefaultSlots(p.subjects));
  const [query, setQuery] = useState("");
  const [track, setTrack] = useState<TrackKind | "All">("All");
  const [autofillNote, setAutofillNote] = useState("");

  const electiveOptions = useMemo(() => {
    const coreSet = new Set(CORE);
    return offeredSubjects(p).filter((s) => !coreSet.has(s.id));
  }, [p]);

  const estimated = useMemo(
    () => estimateSubjectGrades(topics, attempts, papers),
    [topics, attempts, papers],
  );

  const agg = useMemo(() => overallAggregate(slots), [slots]);
  const anyFilled = slots.some((s) => s.grade > 0);

  function autofillFromScores() {
    const estKeys = Object.keys(estimated);
    if (!estKeys.length) {
      setAutofillNote("Complete a lesson check, timed quiz, or exam paper first to autofill your estimated grades.");
      return;
    }
    const coreSet = new Set(CORE);
    const scoredElectives = estKeys
      .filter((id) => !coreSet.has(id))
      .sort((a, b) => estimated[a].gradeNum - estimated[b].gradeNum);

    let filled = 0;
    const next = slots.map((slot) => {
      if (slot.slot.startsWith("core_")) {
        const hit = estimated[slot.subjectId];
        if (hit) {
          filled += 1;
          return { ...slot, grade: hit.gradeNum };
        }
        return slot;
      }
      return slot;
    });

    const usedElectives = new Set<string>();
    const finalSlots = next.map((slot) => {
      if (!slot.slot.startsWith("elective_")) return slot;
      const direct = estimated[slot.subjectId];
      if (direct && !usedElectives.has(slot.subjectId)) {
        usedElectives.add(slot.subjectId);
        filled += 1;
        return { ...slot, grade: direct.gradeNum };
      }
      const spare = scoredElectives.find((id) => !usedElectives.has(id));
      if (spare) {
        usedElectives.add(spare);
        filled += 1;
        return { ...slot, subjectId: spare, grade: estimated[spare].gradeNum };
      }
      return slot;
    });

    setSlots(finalSlots);
    setAutofillNote(
      filled > 0
        ? `Autofilled ${filled} ${filled === 1 ? "subject" : "subjects"} from your EduClass checks and exam papers. Tweak any grade to run what-if scenarios.`
        : "No matching subject scores found yet — select grades below or take a quick quiz first.",
    );
  }

  function setSlotGrade(slotKey: string, grade: number) {
    setSlots((prev) => prev.map((s) => (s.slot === slotKey ? { ...s, grade } : s)));
  }

  function setElectiveSubject(slotKey: string, subjectId: string) {
    setSlots((prev) =>
      prev.map((s) => {
        if (s.slot !== slotKey) return s;
        const est = estimated[subjectId];
        return { ...s, subjectId, grade: est ? est.gradeNum : s.grade };
      }),
    );
  }

  function boostSubject(subjectId: string, programmeName: string, shortInst: string) {
    const subjectName = subjectById(subjectId).name;
    try {
      sessionStorage.setItem(
        "educlass:custom-quiz-seed",
        JSON.stringify({
          subjectId,
          topic: `WASSCE ${subjectName} grade boost`,
          notes: `Targeted WASSCE revision quiz to raise ${subjectName} for ${programmeName} (${shortInst}). Focus on high-frequency examination questions with clear worked explanations.`,
          questionCount: 5,
          durationMinutes: 10,
        }),
      );
    } catch {}
    router.push("/app/studio/custom-quiz");
  }

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GHANA_PROGRAMMES.filter((prog) => {
      if (track !== "All" && prog.track !== track) return false;
      if (!q) return true;
      return (
        prog.name.toLowerCase().includes(q) ||
        prog.institution.toLowerCase().includes(q) ||
        prog.shortInst.toLowerCase().includes(q) ||
        prog.track.toLowerCase().includes(q) ||
        prog.requirementNote.toLowerCase().includes(q)
      );
    })
      .map((prog) => matchProgramme(prog, slots, p.subjects))
      .sort(
        (a, b) =>
          STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
          b.subjectFit - a.subjectFit ||
          (a.gap ?? 99) - (b.gap ?? 99) ||
          a.programme.cutoffMin - b.programme.cutoffMin,
      );
  }, [query, track, slots, p.subjects]);

  const onTrackCount = matches.filter((m) => m.status === "on_track").length;
  const closeCount = matches.filter((m) => m.status === "close").length;

  return (
    <>
      <section className="grid gap-4 rounded-3xl border border-line bg-wash p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">WASSCE aggregate simulator</h2>
            <p className="mt-1 text-sm text-ink-2">
              English, Core Maths, required 3rd core (General Science or Social Studies), and your best 3 electives count.
            </p>
          </div>
          <div className="rounded-2xl bg-bg px-4 py-2.5 text-right border border-line">
            <span className="block text-xs font-semibold uppercase tracking-wide text-ink-3">Best-6 aggregate</span>
            <strong className="font-display text-2xl tabular-nums">{agg ?? "—"}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={autofillFromScores}>Autofill from my EduClass scores</Button>
          {anyFilled && (
            <Button
              look="soft"
              onClick={() => {
                setSlots((prev) => prev.map((s) => ({ ...s, grade: 0 })));
                setAutofillNote("");
              }}
            >
              Clear grades
            </Button>
          )}
        </div>
        {autofillNote && (
          <p role="status" className="text-sm text-ink-2">
            {autofillNote}
          </p>
        )}

        <div className="grid gap-3 pt-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">Core subjects</p>
          <div className="grid grid-cols-2 gap-3">
            {slots
              .filter((s) => s.slot.startsWith("core_"))
              .map((s) => (
                <SelectField
                  key={s.slot}
                  label={subjectById(s.subjectId).name}
                  value={s.grade}
                  onChange={(e) => setSlotGrade(s.slot, Number(e.target.value))}
                >
                  <option value={0}>Grade</option>
                  {WAEC_GRADES.map((g, idx) => (
                    <option key={g} value={idx + 1}>
                      {g}
                    </option>
                  ))}
                </SelectField>
              ))}
          </div>

          <p className="pt-2 text-xs font-semibold uppercase tracking-wide text-ink-3">
            Electives (best 3 count)
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {slots
              .filter((s) => s.slot.startsWith("elective_"))
              .map((s, idx) => (
                <div key={s.slot} className="grid grid-cols-[1fr_92px] gap-2 rounded-2xl border border-line bg-bg p-3">
                  <SelectField
                    label={`Elective ${idx + 1}`}
                    value={s.subjectId}
                    onChange={(e) => setElectiveSubject(s.slot, e.target.value)}
                  >
                    {!electiveOptions.some((o) => o.id === s.subjectId) && (
                      <option value={s.subjectId}>{subjectById(s.subjectId).name}</option>
                    )}
                    {electiveOptions.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    label="Grade"
                    value={s.grade}
                    onChange={(e) => setSlotGrade(s.slot, Number(e.target.value))}
                  >
                    <option value={0}>—</option>
                    {WAEC_GRADES.map((g, gIdx) => (
                      <option key={g} value={gIdx + 1}>
                        {g}
                      </option>
                    ))}
                  </SelectField>
                </div>
              ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl">Ghana university &amp; TVET cutoff matcher</h2>
          {agg !== null && (
            <p className="text-sm font-medium text-ink-2">
              {onTrackCount} on track · {closeCount} close
            </p>
          )}
        </div>

        <p className="rounded-2xl border border-line bg-gold-wash px-4 py-3 text-sm text-ink">
          {CUTOFF_DISCLAIMER}
        </p>

        <Field
          label="Search university or programme"
          hideLabel
          placeholder="Search KNUST, UG, Nursing, Computer Science, Ashesi, ATU..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by career track">
          {(["All", ...TRACKS] as const).map((t) => (
            <Button key={t} look={track === t ? "solid" : "soft"} onClick={() => setTrack(t)}>
              {t}
            </Button>
          ))}
        </div>

        {matches.length === 0 ? (
          <p className="rounded-3xl bg-wash p-6 text-center text-ink-2">
            No programmes match “{query}”. Try another university or clear the track filter.
          </p>
        ) : (
          <div className="grid gap-3">
            {matches.map((m) => {
              const { programme: prog, status, aggregate: progAgg, gap, hasWeakCredit, weakestCounted } = m;
              const badgeClass =
                status === "on_track"
                  ? "bg-yes-wash text-yes"
                  : status === "close"
                    ? "bg-gold-wash text-ink"
                    : "bg-wash text-ink-2";
              const badgeText =
                status === "on_track"
                  ? `On track · Agg ${progAgg}`
                  : status === "close"
                    ? hasWeakCredit && gap === 0
                      ? `Lift D7–F9 credit · Agg ${progAgg}`
                      : `${gap} ${gap === 1 ? "pt" : "pts"} away — push!`
                    : status === "stretch"
                      ? `Stretch · ${gap} pts away`
                      : "Enter 6 grades";
              const showBoost =
                weakestCounted && (status === "close" || status === "stretch" || weakestCounted.grade >= 3);

              return (
                <article
                  key={prog.id}
                  className="grid gap-3 rounded-3xl border border-line bg-bg p-5 transition-colors hover:bg-wash/40"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">
                        {prog.institution} · {prog.track}
                      </p>
                      <h3 className="mt-0.5 font-display text-xl">{prog.name}</h3>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}>
                      {badgeText}
                    </span>
                  </div>

                  <p className="text-sm text-ink-2">{prog.requirementNote}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-ink">
                      Typical cutoff · <strong className="tabular-nums">{prog.cutoffMin}–{prog.cutoffMax}</strong>
                    </span>
                    <a
                      className="font-semibold underline underline-offset-4"
                      target="_blank"
                      rel="noreferrer"
                      href={prog.url}
                    >
                      Explore {prog.shortInst} ↗
                    </a>
                  </div>

                  {showBoost && weakestCounted && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-wash px-4 py-3">
                      <span className="text-sm text-ink-2">
                        Biggest lift: <strong className="text-ink">{weakestCounted.name}</strong> (currently{" "}
                        {weakestCounted.label})
                      </span>
                      <Button
                        look="solid"
                        onClick={() => boostSubject(weakestCounted.subjectId, prog.name, prog.shortInst)}
                      >
                        Boost {weakestCounted.name} with Timed Quiz <ArrowRight className="size-4" />
                      </Button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid gap-3 rounded-3xl bg-wash p-5">
        <h2 className="font-display text-xl">Ask EduClass Pathfinder</h2>
        <p className="text-sm text-ink-2">
          Get tailored advice on Ghanaian career paths, TVET progressions, and scholarship preparation using your
          subjects and current aggregate.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            disabled={ai.busy}
            onClick={() => {
              const topNames = matches
                .slice(0, 3)
                .map((m) => `${m.programme.name} (${m.programme.shortInst})`)
                .join(", ");
              ai.ask(
                "Help me plan Ghanaian university, TVET, and career paths based on my subjects (" +
                  p.subjects.map((id) => subjectById(id).name).join(", ") +
                  ") and interest in " +
                  (track === "All" ? p.programme || "my courses" : track) +
                  ". Estimated WASSCE aggregate: " +
                  (agg ?? "not entered yet") +
                  ". Top matched programmes I am looking at: " +
                  (topNames || "general options") +
                  ". Suggest three concrete paths, how to strengthen my weakest subjects, and practical funding/scholarship steps without fabricating official admission deadlines.",
              );
            }}
          >
            Explore my options
          </Button>
          <a
            className="text-sm font-semibold underline underline-offset-4"
            target="_blank"
            rel="noreferrer"
            href="https://www.scholarships.gov.gh/"
          >
            Ghana Scholarships Secretariat ↗
          </a>
        </div>
        {ai.output}
      </section>
    </>
  );
}
export function Recap() {
  const [days, set] = useState(7);
  const today = dayKey(),
    inside = (key: string) => {
      const delta = daysBetween(key, today);
      return delta >= 0 && delta < days;
    };
  const activity = useAll("activity").filter((a) => inside(a.id) && a.seconds > 0);
  const attempts = useAll("attempt").filter((a) => inside(dayKey(a.at))),
    topics = useAll("topic");
  const studied = topics.filter((t) => t.lastStudied && inside(dayKey(t.lastStudied)));
  const subjects = [...new Set(studied.map((t) => t.subjectId))];
  const stats = [
    [Math.floor(activity.reduce((sum, a) => sum + a.seconds, 0) / 60), "Study minutes"],
    [activity.length, "Active days"],
    [attempts.length, "Questions"],
    [attempts.filter((a) => a.answer === a.chosen).length, "Correct"],
    [studied.length, "Topics studied"],
    [studied.filter((t) => (t.mastery ?? 0) >= 0.8).length, "At mastery"],
  ] as const;
  async function share() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1200;
    const c = canvas.getContext("2d")!,
      theme = getComputedStyle(document.body);
    c.fillStyle = theme.backgroundColor === "rgba(0, 0, 0, 0)" ? "#000" : theme.backgroundColor;
    c.fillRect(0, 0, 1080, 1200);
    c.fillStyle = theme.color;
    c.font = "bold 65px sans-serif";
    c.fillText("EduClass", 85, 135);
    c.font = "42px sans-serif";
    c.fillText("My last " + days + " days · " + today, 85, 220);
    stats.forEach(([v, l], i) => {
      const x = 85 + (i % 2) * 490,
        y = 420 + Math.floor(i / 2) * 260;
      c.font = "bold 96px sans-serif";
      c.fillText(String(v), x, y);
      c.font = "38px sans-serif";
      c.fillText(l, x, y + 68);
    });
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], "educlass.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
        }
      }
      saveAs(blob, "educlass-recap.png");
    });
  }
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {[7, 30, 365].map((d) => (
          <Button key={d} look={days === d ? "solid" : "soft"} onClick={() => set(d)}>
            {d} days
          </Button>
        ))}
      </div>
      <section className="rounded-3xl bg-ink p-6 text-bg">
        <h2 className="text-2xl">My last {days} days</h2>
        <div className="mt-6 grid grid-cols-2 gap-6">
          {stats.map(([v, l]) => (
            <div key={l}>
              <strong className="block text-3xl">{v}</strong>
              {l}
            </div>
          ))}
        </div>
      </section>
      {subjects.map((id) => (
        <p key={id}>
          {subjectById(id).name} · {studied.filter((t) => t.subjectId === id).length} topics studied
        </p>
      ))}
      <Button onClick={share}>Share or download recap</Button>
      <p className="text-sm text-ink-2">Only the six totals and date appear on the image.</p>
    </>
  );
}
export function Lab() {
  const [mode, select] = useState("Circuit"),
    [a, setA] = useState(10),
    [b, setB] = useState(20),
    [v, setV] = useState(6),
    [parallel, toggle] = useState(false),
    ai = useAI();
  const wire = circuit(v, a, b, parallel),
    angle = (b * Math.PI) / 180,
    speed = a,
    gravity = v,
    range = (speed ** 2 * Math.sin(2 * angle)) / gravity,
    height = (speed * Math.sin(angle)) ** 2 / (2 * gravity);
  const text =
    mode === "Circuit"
      ? v +
        " V · " +
        a +
        " Ω and " +
        b +
        " Ω in " +
        (parallel ? "parallel" : "series") +
        " · " +
        wire.resistance.toFixed(2) +
        " Ω total · " +
        wire.current.toFixed(3) +
        " A · " +
        wire.power.toFixed(2) +
        " W"
      : mode === "Motion"
        ? speed +
          " m/s at " +
          b +
          "° · gravity " +
          gravity +
          " m/s² · range " +
          range.toFixed(2) +
          " m · peak " +
          height.toFixed(2) +
          " m"
        : "Right triangle · sides " + a + " and " + b + " · hypotenuse " + Math.hypot(a, b).toFixed(2) + " · area " + (a * b) / 2;
  const slider = (label: string, n: number, max: number, change: (n: number) => void) => (
    <label className="grid gap-2">
      {label} · {n}
      <input
        className="w-full accent-current"
        type="range"
        min={1}
        max={max}
        value={n}
        onChange={(e) => change(+e.target.value)}
      />
    </label>
  );
  const scale = 290 / Math.max(range, height * 2, 1);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {["Circuit", "Motion", "Geometry"].map((s) => (
          <Button
            key={s}
            look={mode === s ? "solid" : "soft"}
            onClick={() => {
              select(s);
              ai.set("");
            }}
          >
            {s}
          </Button>
        ))}
      </div>
      <div className="rounded-3xl bg-wash p-4">
        <svg
          viewBox="0 0 340 200"
          role="img"
          aria-label={text}
          className="w-full"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          {mode === "Circuit" ? (
            <>
              <path
                d={
                  parallel
                    ? "M30 95V35H145M195 35H308V165H30V110M30 72H145M195 72H308"
                    : "M30 95V35H145M195 35H308V165H195M145 165H30V110"
                }
              />
              <path d="M14 95H46M21 110H39" />
              <rect x="145" y="35" width="50" height="14" transform="translate(0 -7)" />
              <rect x="145" y={parallel ? 65 : 158} width="50" height="14" />
              <g fill="currentColor" stroke="none" textAnchor="middle">
                <text x="170" y="20">
                  {a} Ω
                </text>
                <text x="170" y={parallel ? 103 : 150}>
                  {b} Ω
                </text>
                <text x="74" y="108">
                  {v} V
                </text>
              </g>
            </>
          ) : mode === "Motion" ? (
            <>
              <path d="M20 175H325" />
              <path d={"M20 175 q" + (range * scale) / 2 + " " + -height * scale * 2 + " " + range * scale + " 0"} />
              <circle cx={20 + (range * scale) / 2} cy={175 - height * scale} r="5" fill="currentColor" />
            </>
          ) : (
            <path d={"M40 175h" + a * 3 + "L40 " + (175 - b * 1.8) + "Z M52 175v-12h-12"} />
          )}
        </svg>
        <strong>{text}</strong>
      </div>
      {mode === "Circuit" && (
        <Button look="soft" onClick={() => toggle(!parallel)}>
          Switch to {parallel ? "series" : "parallel"}
        </Button>
      )}
      {slider(mode === "Circuit" ? "R1 (Ω)" : mode === "Motion" ? "Speed (m/s)" : "Base", a, 85, setA)}
      {slider(mode === "Circuit" ? "R2 (Ω)" : mode === "Motion" ? "Launch angle (°)" : "Height", b, 89, setB)}
      {mode !== "Geometry" && slider(mode === "Circuit" ? "Voltage (V)" : "Gravity (m/s²)", v, 24, setV)}
      <p>
        {mode === "Circuit"
          ? "Ideal DC circuit. Change one resistor and predict the current."
          : mode === "Motion"
            ? "Level ground without air resistance. Which angle gives the greatest range?"
            : "Diagram is illustrative. Try 3 and 4 to check Pythagoras."}
      </p>
      <Button
        disabled={ai.busy}
        onClick={() =>
          ai.ask("Teach me the formula behind this simulation. Explain the result and suggest one experiment: " + text)
        }
      >
        Explain this result
      </Button>
      {ai.output}
      <Save title={mode + " experiment"} subject={mode === "Geometry" ? "core_maths" : "physics"} text={text} />
    </>
  );
}
