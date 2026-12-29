"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, RefreshCw, RotateCw, Shuffle } from "lucide-react";
import { APPLE_SPRING, GlassButton } from "@/components/glass-ui";
import { RichStudyText } from "@/components/rich-study-text";

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  tag?: string;
}

export function parseFlashcardsFromText(raw: string): FlashcardItem[] {
  const trimmed = raw.trim();
  // Try JSON array first
  try {
    const cleaned = trimmed.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const arr = JSON.parse(cleaned) as Array<{ front?: string; back?: string; q?: string; a?: string; tag?: string }>;
    if (Array.isArray(arr) && arr.length > 0 && (arr[0].front || arr[0].q)) {
      return arr.map((item, idx) => ({
        id: `fc_${idx}`,
        front: String(item.front ?? item.q ?? "").trim(),
        back: String(item.back ?? item.a ?? "").trim(),
        tag: item.tag ? String(item.tag) : undefined,
      }));
    }
  } catch {}

  // Parse Q1 / A1 markdown patterns
  const cards: FlashcardItem[] = [];
  const regex = /\*\*Q\d+[^:]*:\*\*\s*([\s\S]*?)\n+\*\*A\d+[^:]*:\*\*\s*([\s\S]*?)(?=\n+\*\*Q\d+|$)/gi;
  let m: RegExpExecArray | null;
  let idx = 0;
  while ((m = regex.exec(trimmed)) !== null) {
    cards.push({
      id: `fc_${idx++}`,
      front: m[1].trim(),
      back: m[2].trim(),
    });
  }
  return cards;
}

export function FlashcardDeck({
  cards,
  onComplete,
}: {
  cards: FlashcardItem[];
  onComplete?: () => void;
}) {
  const [queue, setQueue] = useState<FlashcardItem[]>(cards);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);
  const [flipped, setFlipped] = useState(false);

  if (cards.length === 0) return null;

  const current = queue[0];
  const masteredCount = masteredIds.length;
  const pct = Math.round((masteredCount / cards.length) * 100);

  function markMastered() {
    if (!current) return;
    setFlipped(false);
    const nextMastered = masteredIds.includes(current.id)
      ? masteredIds
      : [...masteredIds, current.id];
    setMasteredIds(nextMastered);
    const nextQueue = queue.slice(1);
    setQueue(nextQueue);
    if (nextQueue.length === 0 && onComplete) onComplete();
  }

  function markReviewAgain() {
    if (!current) return;
    setFlipped(false);
    setQueue((prev) => [...prev.slice(1), current]);
  }

  function resetDeck(shuffle = false) {
    setFlipped(false);
    setMasteredIds([]);
    const copy = [...cards];
    if (shuffle) {
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
    }
    setQueue(copy);
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2 text-[12px]">
        <span className="font-medium text-[#2D5947]">
          Mastered {masteredCount} of {cards.length} ({pct}%)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => resetDeck(true)}
            className="inline-flex items-center gap-1 text-[#57534E] hover:text-[#1C1B19] cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Shuffle
          </button>
          <button
            type="button"
            onClick={() => resetDeck(false)}
            className="inline-flex items-center gap-1 text-[#57534E] hover:text-[#1C1B19] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="h-1.5 rounded-full bg-[#EEE9DF] overflow-hidden">
        <div
          className="h-full rounded-full bg-[#2D5947] transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {!current ? (
        <div className="rounded-[18px] bg-[#E7EFEA] border border-[#2D5947]/20 p-6 text-center space-y-2.5">
          <p className="font-display text-[20px] font-medium text-[#1C1B19]">
            Deck mastered!
          </p>
          <p className="text-[13px] text-[#57534E]">
            You completed all {cards.length} flashcards in this session.
          </p>
          <GlassButton variant="clear" size="sm" onClick={() => resetDeck(true)}>
            Practice again
          </GlassButton>
        </div>
      ) : (
        <>
          <motion.button
            key={`${current.id}-${flipped ? "back" : "front"}`}
            type="button"
            initial={{ opacity: 0.6, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={APPLE_SPRING}
            onClick={() => setFlipped((f) => !f)}
            className={`w-full min-h-[190px] rounded-[20px] border p-5 sm:p-6 text-left flex flex-col justify-between cursor-pointer transition-colors ${
              flipped
                ? "bg-[#FDFCF9] border-[#2D5947]/35 shadow-[0_14px_30px_-16px_rgba(45,89,71,0.2)]"
                : "bg-[#F6F2E9] border-[#1C1B19]/[0.12] hover:border-[#B44722]/40"
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.06em]">
              <span className={flipped ? "text-[#2D5947]" : "text-[#B44722]"}>
                {flipped ? "Answer" : "Question"}
              </span>
              <span className="inline-flex items-center gap-1 text-[#7D776F]">
                <RotateCw className="w-3 h-3" />
                Tap to flip
              </span>
            </div>

            <div className="my-4">
              <RichStudyText content={flipped ? current.back : current.front} />
            </div>

            <div className="text-[11px] text-[#7D776F] font-mono-num">
              {queue.length} remaining in queue
            </div>
          </motion.button>

          <div className="grid grid-cols-2 gap-2.5">
            <GlassButton variant="clear" size="md" type="button" onClick={markReviewAgain}>
              <RefreshCw className="w-3.5 h-3.5 text-[#B44722]" />
              Still learning
            </GlassButton>
            <GlassButton variant="tinted" size="md" type="button" onClick={markMastered}>
              <Check className="w-3.5 h-3.5" />
              Mastered
            </GlassButton>
          </div>
        </>
      )}
    </div>
  );
}
