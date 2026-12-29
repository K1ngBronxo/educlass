"use client";
import { useState, useEffect, useRef } from "react";
import { useProfile } from "@/lib/session";
import { newId, useAll, vault } from "@/lib/vault";
import { getQuestions, problemText, addTopic } from "@/lib/tutor";
import { grade, score, type Paper } from "@/lib/studio";
import { subjectById } from "@/lib/subjects";
import { resources } from "@/lib/curriculum";
import { distinct, shuffle } from "@/lib/games";
import { Subject, useAI } from "./shared";
import { StudyText } from "../study-text";
import { Button, SelectField, Problem, TextArea, LinkButton } from "../ui";
export default function Exam() {
  const p = useProfile(),
    history = [...useAll("paper")].sort((a, b) => b.until - a.until);
  const [subject, pick] = useState(p.subjects[0] || "core_maths"),
    [exam, select] = useState("WASSCE"),
    [count, size] = useState(10),
    [id, view] = useState(() => history.find((r) => !r.finished)?.id || ""),
    [index, go] = useState(0),
    [issue, warn] = useState(""),
    [status, say] = useState(""),
    [now, tick] = useState(Date.now);
  const running = useRef(false),
    ai = useAI(),
    paper = history.find((h) => h.id === id);
  const left = paper ? Math.max(0, Math.ceil((paper.until - now) / 1000)) : 0;
  function finish(key: string) {
    const row = vault.get("paper", key);
    if (!row || row.finished) return;
    const time = Date.now();
    vault.patch("paper", key, { finished: time });
    row.questions.forEach((q, i) =>
      vault.put("attempt", key + "_" + i, { ...q, at: time, chosen: row.answers[i] ?? -1, topicId: row.topicId, fixed: false }),
    );
  }
  useEffect(() => {
    if (!paper || paper.finished) return;
    const update = () => {
      tick(Date.now());
      if (Date.now() >= paper.until) finish(paper.id);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [paper]);
  async function start(saved: boolean) {
    if (running.current) return;
    running.current = true;
    warn("");
    try {
      const title = exam + " · " + subjectById(subject).name;
      const pool = vault.all("topic").filter((t) => t.subjectId === subject);
      const existing = shuffle(distinct(vault.all("attempt").filter((a) => pool.some((t) => t.id === a.topicId)))).slice(
        0,
        count,
      );
      if (saved && !existing.length) {
        warn("No previous questions in this subject. Start with a new paper.");
        return;
      }
      const headings = resources.filter((r) => r.subject === subject && r.kind === "learner").flatMap((r) => r.topics);
      const topicId =
        pool.find((t) => t.title === title)?.id ??
        addTopic({
          subjectId: subject,
          title,
          summary: (exam === "BECE"
            ? "Ghana junior high school, Basic 7 to 9. "
            : "Ghana SHS revision. " + headings.slice(0, 25).join(", ")
          ).slice(0, 550),
        });
      let questions: Paper["questions"] = saved
        ? existing.map(({ prompt, options, answer, explanation }) => ({ prompt, options, answer, explanation }))
        : [];
      for (let batch = 0; !saved && questions.length < count && batch < Math.ceil(count / 10) + 1; batch++) {
        say("Preparing paper · " + questions.length + " of " + count);
        const focus = exam === "WASSCE" ? shuffle(headings).slice(0, 6).join(", ") : "BECE junior high level only";
        questions = distinct([
          ...questions,
          ...(await getQuestions(
            topicId,
            Math.min(10, count - questions.length),
            title + ". Original exam questions. Focus on " + focus,
          )),
        ]).slice(0, count);
      }
      if (!questions.length) {
        warn("No questions available.");
        return;
      }
      const key = newId(),
        until = Date.now() + questions.length * 90000 + 600000;
      vault.put("paper", key, {
        topicId,
        subject,
        exam,
        questions,
        answers: questions.map(() => -1),
        theory: "Explain your reasoning for the first question. Show any working and explain why another option is incorrect.",
        response: "",
        until,
      });
      tick(Date.now());
      go(0);
      view(key);
    } catch (e) {
      warn(problemText(e));
    } finally {
      say("");
      running.current = false;
    }
  }
  if (!paper)
    return (
      <>
        <p>
          Original practice papers with a written response. Allow 90 seconds per objective question plus 10 minutes for theory.
          Practice grades are estimates, not official WAEC results.
        </p>
        <Subject value={subject} pick={pick} />
        <SelectField label="Exam" value={exam} onChange={(e) => select(e.target.value)}>
          <option>WASSCE</option>
          <option>BECE</option>
        </SelectField>
        <SelectField label="Objective questions" value={count} onChange={(e) => size(+e.target.value)}>
          {[5, 10, 20, 40, 50].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </SelectField>
        <Button disabled={!!status} onClick={() => start(false)}>
          {status || "Generate and start"}
        </Button>
        <Button look="soft" disabled={!!status} onClick={() => start(true)}>
          Use up to {count} saved questions
        </Button>
        {issue && <Problem text={issue} />}
        <h2 className="text-xl">Readiness by subject</h2>
        <p className="text-sm text-ink-2">
          Based on your latest two completed {exam} practice papers for each subject. Use this to choose where to revise.
        </p>
        {[...new Set(history.filter((h) => h.finished && h.exam === exam).map((h) => h.subject))].map((key) => {
          const [last, previous] = history
            .filter((h) => h.finished && h.exam === exam && h.subject === key)
            .sort((a, b) => b.finished! - a.finished!);
          const change = previous ? score(last) - score(previous) : 0;
          return (
            <div className="rounded-2xl border border-line p-4" key={key}>
              <strong>
                {subjectById(key).name} · {score(last)}%
              </strong>
              <p className="text-sm">
                {previous ? (change > 0 ? "+" : "") + change + " points since the previous paper" : "First paper"} ·{" "}
                {score(last) < 60 ? "Review missed questions" : "Keep practising"}
              </p>
            </div>
          );
        })}
        {!history.some((h) => h.finished && h.exam === exam) && <p>Finish your first {exam} paper to see your scores here.</p>}
        <h2 className="text-xl">Previous papers</h2>
        {history.map((h) => (
          <button
            onClick={() => {
              view(h.id);
              go(0);
              ai.set("");
            }}
            className="rounded-2xl bg-wash p-4 text-left"
            key={h.id}
          >
            {h.exam} · {subjectById(h.subject).name} ·{" "}
            {h.finished ? score(h) + "% · " + new Date(h.finished).toLocaleDateString() : "Resume"}
          </button>
        ))}
      </>
    );
  if (paper.finished)
    return (
      <>
        <div className="rounded-3xl bg-wash p-5">
          <p>
            {paper.exam} · {subjectById(paper.subject).name}
          </p>
          <h2 className="text-4xl">
            {score(paper)}% {paper.exam === "WASSCE" && "· ≈ " + grade(score(paper))}
          </h2>
          <p>Objective practice only · {paper.questions.length} questions</p>
        </div>
        <LinkButton href="/app/studio/mistakes">Review mistakes</LinkButton>
        {paper.response && (
          <>
            <h2>Theory</h2>
            <p>{paper.response}</p>
            {paper.feedback ? (
              <StudyText text={paper.feedback} />
            ) : (
              <>
                <Button
                  disabled={ai.busy}
                  onClick={async () => {
                    const q = paper.questions[0];
                    const result = await ai.ask(
                      "Give formative feedback on this theory response, including a strength and a correction. No official grade. Question: " +
                        q.prompt +
                        " Options: " +
                        q.options.join(", ") +
                        ". Correct: " +
                        q.options[q.answer] +
                        ". Task: " +
                        paper.theory +
                        ". Student answer: " +
                        paper.response,
                    );
                    if (result) vault.patch("paper", id, { feedback: result });
                  }}
                >
                  Review with AI
                </Button>
                {ai.output}
              </>
            )}
          </>
        )}
        {paper.questions.map((q, i) => (
          <details className="rounded-2xl border border-line p-4" key={i}>
            <summary>
              Question {i + 1} · {paper.answers[i] === q.answer ? "Correct" : paper.answers[i] === -1 ? "Skipped" : "Review"}
            </summary>
            <StudyText text={q.prompt} />
            <p>You chose {q.options[paper.answers[i]] ?? "no option"}</p>
            <strong>{q.options[q.answer]}</strong>
            <StudyText text={q.explanation} />
          </details>
        ))}
        <Button onClick={() => view("")}>Back to papers</Button>
      </>
    );
  const q = paper.questions[index];
  function change(patch: Partial<Paper>) {
    if (Date.now() >= paper!.until) finish(id);
    else vault.patch("paper", id, patch);
  }
  return (
    <>
      <div className="sticky top-16 flex justify-between rounded-2xl bg-wash p-4 font-semibold tabular-nums">
        <span>
          {paper.answers.filter((n) => n >= 0).length}/{paper.questions.length} answered
        </span>
        <span>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </span>
      </div>
      {q ? (
        <>
          <h2>Question {index + 1}</h2>
          <StudyText text={q.prompt} />
          {q.options.map((opt, i) => (
            <button
              key={i}
              className={
                "rounded-2xl border p-4 text-left " + (paper.answers[index] === i ? "border-ink bg-wash" : "border-line")
              }
              aria-pressed={paper.answers[index] === i}
              onClick={() => change({ answers: paper.answers.map((a, j) => (j === index ? i : a)) })}
            >
              <StudyText text={opt} />
            </button>
          ))}
        </>
      ) : (
        <>
          <h2>Written response</h2>
          <StudyText text={paper.questions[0].prompt} />
          <p>{paper.theory}</p>
          <TextArea
            label="Your reasoning"
            value={paper.response}
            rows={6}
            maxLength={3000}
            onChange={(e) => change({ response: e.target.value })}
          />
        </>
      )}
      <div className="flex justify-between">
        <Button disabled={!index} look="soft" onClick={() => go(index - 1)}>
          Back
        </Button>
        {q && <Button onClick={() => go(index + 1)}>Next</Button>}
      </div>
      <Button
        look="soft"
        onClick={() => {
          if (confirm("Submit now? Unanswered questions count as missed.")) finish(id);
        }}
      >
        Submit paper
      </Button>
    </>
  );
}
