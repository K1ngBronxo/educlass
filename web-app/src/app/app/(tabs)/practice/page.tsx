"use client";

import Link from "next/link";
import { Cards, Repair, SubjectIcon } from "@/components/icons";
import { LinkButton, Meter } from "@/components/ui";
import { useStudyPath } from "@/lib/hooks";
import { subjectById } from "@/lib/subjects";
import { useAll } from "@/lib/vault";

export default function PracticePage() {
  const { now } = useStudyPath();
  const due = useAll("card").filter((c) => c.due <= now).length;
  const missed = useAll("attempt").filter((a) => a.chosen !== a.answer && !a.fixed).length;
  const topics = useAll("topic")
    .filter((t) => t.mastery !== null)
    .sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0));

  if (!due && !missed && !topics.length) {
    return (
      <div className="max-w-xl">
        <h1 className="text-[34px] md:text-[44px]">Practice</h1>
        <p className="mt-3 mb-7 text-[18px] text-ink-2">
          You only practise what you have started learning. Finish your first lesson and its questions will be waiting here.
        </p>
        <LinkButton href="/app" size="lg">
          Go to your path
        </LinkButton>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-[34px] md:text-[44px]">Practice</h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Pile icon={Repair} n={missed} href="/app/practice/mistakes" title="Questions you missed" none="Nothing left to fix" action="Try them again" />
        <Pile icon={Cards} n={due} href="/app/practice/cards" title="Cards to go over" none="No cards due" action="Go through them" />
      </div>
      {topics.length > 0 && (
        <section className="mt-12">
          <h2 className="text-[22px]">Test yourself on a topic</h2>
          <p className="mt-1 text-ink-2">Weakest first. You get new questions each time.</p>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {topics.map((t) => (
              <li key={t.id}>
                <Link href={`/app/learn/${t.id}?check=1`} className="group flex items-center gap-4 py-4">
                  <SubjectIcon id={t.subjectId} className="size-7" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-semibold underline-offset-4 group-hover:underline">{t.title}</span>
                    <span className="block text-[15px] text-ink-2">
                      {subjectById(t.subjectId).name}
                      {t.lastScore && `. Last time ${t.lastScore.right} of ${t.lastScore.total}`}
                    </span>
                  </span>
                  <Meter value={t.mastery ?? 0} label={`${t.title}, how secure`} className="w-20 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Pile({ icon: Icon, n, href, title, none, action }: { icon: typeof Cards; n: number; href: string; title: string; none: string; action: string }) {
  return (
    <div className="flex flex-col items-start rounded-[28px] bg-wash p-6">
      <Icon className="mb-5 size-9" />
      <p className="font-display text-[56px] leading-none font-semibold tabular-nums">{n}</p>
      <p className="mt-2 mb-6 text-[17px]">{n ? title : none}</p>
      {n > 0 && (
        <LinkButton href={href} className="mt-auto">
          {action}
        </LinkButton>
      )}
    </div>
  );
}
