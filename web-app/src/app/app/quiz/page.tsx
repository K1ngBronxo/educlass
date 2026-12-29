"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CodeBox } from "@/components/code-box";
import { FocusScreen } from "@/components/focus-screen";
import { SubjectIcon } from "@/components/icons";
import { LinkButton, Problem, Thinking } from "@/components/ui";
import { distinct, shuffle } from "@/lib/games";
import { useProfile, useSession } from "@/lib/session";
import { subjectById } from "@/lib/subjects";
import { call } from "@/lib/together";
import { getQuestions, problemText } from "@/lib/tutor";
import type { Question } from "@/lib/types";
import { useAll, vault } from "@/lib/vault";

const COUNT = 6;

export default function LiveQuizPage() {
  const router = useRouter();
  const { accounts } = useSession();
  const { name } = useProfile();
  const topics = useAll("topic")
    .filter((t) => t.mastery !== null || t.stage !== null)
    .sort((a, b) => (b.lastStudied ?? 0) - (a.lastStudied ?? 0));
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");

  async function start(topicId: string, title: string) {
    setBusy(title);
    setProblem("");
    try {
      let questions: Question[];
      try {
        questions = await getQuestions(topicId, COUNT);
      } catch (err) {
        // The tutor is away. Questions from earlier checks still make a quiz.
        questions = shuffle(distinct(vault.all("attempt").filter((a) => a.topicId === topicId))).slice(0, COUNT);
        if (questions.length < 3) throw err;
      }
      const { code } = await call<{ code: string }>("makeQuiz", {
        name,
        title,
        questions: questions.map(({ prompt, options, answer, explanation }) => ({ prompt, options, answer, explanation })),
      });
      const group=new URLSearchParams(location.search).get("group");
      if(group&&confirm("Share this quiz code with the room’s group chat?")){
        try{await call("say",{group,text:"Live quiz · "+title+" · Enter "+code+" under Together to join."})}
        catch{alert("Could not share automatically. Share the quiz code with your group.")}
      }
      router.push(`/app/quiz/${code}`);
    } catch (err) {
      setProblem(problemText(err));
      setBusy("");
    }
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
      <CodeBox quizOnly />
      <section className="mt-12 pb-16">
        <h3 className="text-[22px]">Start one yourself</h3>
        {busy ? (
          <div className="mt-6">
            <Thinking label={`Writing questions on ${busy}`} />
          </div>
        ) : topics.length ? (
          <>
            <p className="mt-1 text-ink-2">Pick something you have started learning.</p>
            {problem && <Problem text={problem} className="mt-4" />}
            <ul className="mt-4 divide-y divide-line border-y border-line">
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
          </>
        ) : (
          <p className="mt-1 text-ink-2">Start your first lesson, and its topic will be ready to play here.</p>
        )}
      </section>
    </FocusScreen>
  );
}
