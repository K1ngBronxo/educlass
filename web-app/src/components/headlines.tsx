"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Story } from "@/lib/news";
import { News, Out } from "./icons";

export function useNews() {
  const [stories, setStories] = useState<Story[] | null>(null);
  const [problem, setProblem] = useState("");
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    setProblem("");
    fetch("/api/news")
      .then(async (res) => {
        const body = (await res.json()) as { stories?: Story[]; error?: string };
        if (!res.ok || !body.stories) throw new Error(body.error);
        if (live) setStories(body.stories);
      })
      .catch(() => live && setProblem("The news did not load. Check your connection and try again."));
    return () => void (live = false);
  }, [turn]);
  return { stories, problem, retry: () => setTurn((t) => t + 1) };
}

export function StoryRow({ story }: { story: Story }) {
  return (
    <a href={story.link} target="_blank" rel="noreferrer" className="group flex items-start gap-3 py-4">
      <span className="min-w-0 flex-1">
        <span className="block text-[18px] leading-snug font-semibold underline-offset-4 group-hover:underline">{story.title}</span>
        <span className="mt-1 block text-[15px] text-ink-2">
          {story.source}, {new Date(story.at).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
        </span>
      </span>
      <Out className="mt-1 size-4 shrink-0 text-ink-3" />
      <span className="sr-only">Opens on {story.source}</span>
    </a>
  );
}

/** The two latest headlines on Today. Nothing at all if the news is not reachable. */
export function Headlines() {
  const { stories } = useNews();
  if (!stories) return null;
  const top = [...stories.filter((s) => s.shs), ...stories.filter((s) => !s.shs)].slice(0, 2);
  return (
    <section>
      <h2 className="flex items-center gap-2 text-xl">
        <News className="size-6" /> Edu News GH
      </h2>
      <div className="mt-1 divide-y divide-line">
        {top.map((s) => (
          <StoryRow key={s.link} story={s} />
        ))}
      </div>
      <Link href="/app/news" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
        All the news
      </Link>
    </section>
  );
}
