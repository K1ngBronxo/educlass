"use client";

import { useState } from "react";
import { StoryRow, useNews } from "@/components/headlines";
import { Segments } from "@/components/segments";
import { Problem, Thinking } from "@/components/ui";

export default function NewsPage() {
  const { stories, problem, retry } = useNews();
  const [view, setView] = useState<"all" | "shs">("all");
  const shown = (stories ?? []).filter((s) => view === "all" || s.shs);
  return (
    <div className="max-w-3xl">
      <h1 className="text-[34px] md:text-[44px]">Edu News GH</h1>
      <p className="mt-2 text-[18px] text-ink-2">Education headlines from Ghanaian newsrooms. Tap one to read it on their site.</p>
      <Segments
        label="Which news"
        value={view}
        onChange={setView}
        className="mt-6"
        options={[
          { id: "all", name: "All education" },
          { id: "shs", name: "SHS and technical" },
        ]}
      />
      <div className="mt-6">
        {problem ? (
          <Problem text={problem} onRetry={retry} />
        ) : !stories ? (
          <Thinking label="Getting the headlines" />
        ) : shown.length ? (
          <ul className="divide-y divide-line border-y border-line">
            {shown.map((s) => (
              <li key={s.link}>
                <StoryRow story={s} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-2">Nothing about SHS or technical schools in the latest headlines.</p>
        )}
      </div>
    </div>
  );
}
