"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AIProgressBar } from "@/components/ai-progress";
import { CodeBox } from "@/components/code-box";
import { FocusScreen } from "@/components/focus-screen";
import { SubjectIcon } from "@/components/icons";
import { Button, Field, LinkButton, Problem, SelectField } from "@/components/ui";
import { backgroundJobs, loadPageDraft, savePageDraft } from "@/lib/background-jobs";
import { resources } from "@/lib/curriculum";
import { useProfile, useSession } from "@/lib/session";
import { curriculumIds, mySubjects, offeredSubjects, subjectById } from "@/lib/subjects";
import { call } from "@/lib/together";
import { addTopic } from "@/lib/tutor";
import { useAll } from "@/lib/vault";

const COUNT = 6;
const FORM_DRAFT_KEY = "live-quiz-form";

function quizTopicsFor(subjectId: string): string[] {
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

export default function LiveQuizPage() {
  const router = useRouter();
  const { accounts } = useSession();
  const profile = useProfile();
  const { name } = profile;
  const allTopics = useAll("topic");
  const topics = allTopics
    .filter((t) => t.mastery !== null || t.stage !== null)
    .sort((a, b) => (b.lastStudied ?? 0) - (a.lastStudied ?? 0));

  const bgJob = useSyncExternalStore(
    backgroundJobs.subscribe,
    () => backgroundJobs.get<{ code: string; title: string; group?: string | null }>("live-quiz"),
    () => undefined,
  );

  const subjects = useMemo(() => offeredSubjects(profile), [profile]);
  const defaultSubject = mySubjects(profile)[0] || subjects[0]?.id || "core_maths";
  const [subjectId, setSubjectId] = useState(defaultSubject);
  const [topicInput, setTopicInput] = useState("");
  const [formLoaded, setFormLoaded] = useState(false);
  const [readyLobby, setReadyLobby] = useState<{ code: string; title: string } | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    const saved = loadPageDraft<{ subjectId?: string; topicInput?: string }>(FORM_DRAFT_KEY);
    if (saved?.subjectId) setSubjectId(saved.subjectId);
    if (typeof saved?.topicInput === "string") setTopicInput(saved.topicInput);
    const savedLobby = loadPageDraft<{ code: string; title: string }>("live-quiz-ready");
    if (savedLobby?.code) setReadyLobby(savedLobby);
    setFormLoaded(true);
  }, []);

  useEffect(() => {
    if (!formLoaded) return;
    savePageDraft(FORM_DRAFT_KEY, { subjectId, topicInput });
  }, [formLoaded, subjectId, topicInput]);

  useEffect(() => {
    if (bgJob?.status === "ready" && bgJob.result) {
      const { code, title, group } = bgJob.result;
      backgroundJobs.clear("live-quiz");
      setReadyLobby({ code, title });
      if (group && confirm("Share this quiz code with the room’s group chat?")) {
        void call("say", { group, text: "Live quiz · " + title + " · Enter " + code + " under Together to join." }).catch(() => {
          alert("Could not share automatically. Share the quiz code with your group.");
        });
      }
      router.push(`/app/quiz/${code}`);
    } else if (bgJob?.status === "error" && bgJob.error) {
      setProblem(bgJob.error);
      backgroundJobs.clear("live-quiz");
    }
  }, [bgJob, router]);

  const busy = bgJob?.status === "running" ? bgJob.label : "";
  const activeSubject = subjects.some((s) => s.id === subjectId) ? subjectId : defaultSubject;
  const suggestions = useMemo(() => quizTopicsFor(activeSubject), [activeSubject]);

  async function start(topicId: string, title: string) {
    if (busy) return;
    setProblem("");
    const group = new URLSearchParams(location.search).get("group");
    await backgroundJobs.startLiveQuizJob({ topicId, title, name, count: COUNT, group });
  }

  async function startAnyTopic(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const title = topicInput.trim() || suggestions[0] || `${subjectById(activeSubject).name} live quiz`;
    const match = allTopics.find(
      (t) => t.subjectId === activeSubject && t.title.trim().toLowerCase() === title.toLowerCase(),
    );
    const topicId =
      match?.id ??
      addTopic({
        title,
        summary: `Live multiplayer quiz on ${title} (${subjectById(activeSubject).name})`,
        subjectId: activeSubject,
      });
    await start(topicId, title);
  }

  if (!accounts) {
    return (
      <FocusScreen title="Live quiz">
        <h2 className="pt-6 text-[34px]">Not switched on yet</h2>
        <p className="mt-2 mb-7 text-[18px] text-ink-2">Soon you will play with friends here. Until then, the games in Practice work on your own.</p>
        <LinkButton href="/app/practice" size="lg">
          Back to practice
        </LinkButton>
      </FocusScreen>
    );
  }
  return (
    <FocusScreen title="Live quiz">
      <h2 className="text-[34px] md:text-[44px]">Play it together</h2>
      <p className="mt-2 mb-8 text-[18px] text-ink-2">Everyone answers on their own phone. The faster you are right, the more you score.</p>
      {readyLobby && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-yes bg-yes-wash p-4">
          <div>
            <p className="font-semibold">Live quiz ready · Code {readyLobby.code}</p>
            <p className="text-sm text-ink-2">{readyLobby.title}</p>
          </div>
          <LinkButton href={`/app/quiz/${readyLobby.code}`}>Open lobby</LinkButton>
        </div>
      )}
      <CodeBox quizOnly />

      <section className="mt-12 pb-16">
        <h3 className="text-[22px]">Start one yourself</h3>
        {busy ? (
          <AIProgressBar
            className="mt-6"
            label={busy}
            kind="live-quiz"
            startedAt={bgJob?.startedAt}
            hint="Session saver is on — you can visit other tabs while AI builds your live quiz and return when it is ready."
          />
        ) : (
          <>
            <form onSubmit={(e) => void startAnyTopic(e)} className="mt-4 grid gap-3 rounded-[28px] border border-line bg-wash p-5">
              <div>
                <h4 className="text-[18px] font-semibold">Generate live quiz on any topic</h4>
                <p className="mt-0.5 text-[14px] text-ink-2">
                  Pick any subject and curriculum topic, or type your own — fresh AI questions launch immediately.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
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
                  label="Topic"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder={suggestions[0] || "Type any topic"}
                />
              </div>

              {suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5" aria-label="Curriculum topic suggestions">
                  {suggestions.slice(0, 6).map((t) => {
                    const picked = topicInput.trim().toLowerCase() === t.toLowerCase();
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopicInput(t)}
                        className={`press rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                          picked
                            ? "border-ink bg-ink text-bg"
                            : "border-line bg-bg text-ink-2 hover:border-edge hover:text-ink"
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              )}

              {problem && <Problem text={problem} className="mt-1" />}

              <div className="pt-1">
                <Button type="submit" size="lg">
                  Generate &amp; start live quiz
                </Button>
              </div>
            </form>

            {topics.length > 0 && (
              <div className="mt-8">
                <p className="text-[15px] font-medium text-ink-2">Or pick a topic you have already started</p>
                <ul className="mt-3 divide-y divide-line border-y border-line">
                  {topics.map((t) => (
                    <li key={t.id}>
                      <button type="button" onClick={() => void start(t.id, t.title)} className="group flex w-full items-center gap-4 py-4 text-left">
                        <SubjectIcon id={t.subjectId} className="size-7" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[18px] font-semibold underline-offset-4 group-hover:underline">{t.title}</span>
                          <span className="block text-[15px] text-ink-2">{subjectById(t.subjectId).name}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>
    </FocusScreen>
  );
}
