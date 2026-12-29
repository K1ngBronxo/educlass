"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { FocusScreen } from "@/components/focus-screen";
import { StudyText } from "@/components/study-text";
import { Button, LinkButton, Meter } from "@/components/ui";
import { afterCard } from "@/lib/path";
import { vault } from "@/lib/vault";

export default function CardsPage() {
  const [pile, setPile] = useState(() =>
    vault
      .all("card")
      .filter((c) => c.due <= Date.now())
      .sort((a, b) => a.due - b.due)
      .slice(0, 20),
  );
  const [total] = useState(pile.length);
  const [open, setOpen] = useState(false);
  const [turn, setTurn] = useState(0);
  const card = pile[0];

  function answer(knew: boolean) {
    // A card seen earlier in this round keeps the "not yet" it was given.
    const current = vault.get("card", card.id);
    if (current) vault.patch("card", card.id, afterCard(current.level, knew));
    setPile(knew ? pile.slice(1) : [...pile.slice(1), card]);
    setOpen(false);
    setTurn((t) => t + 1);
  }

  if (!card) {
    return (
      <FocusScreen title="Cards">
        <div className="pt-6">
          <h2 className="text-[34px]">{total ? "That is all of them" : "No cards are due"}</h2>
          <p className="mt-2 mb-7 text-[18px] text-ink-2">Cards you know come back less and less often.</p>
          <LinkButton href="/app/practice" size="lg">
            Done
          </LinkButton>
        </div>
      </FocusScreen>
    );
  }

  return (
    <FocusScreen title="Cards">
      <Meter value={(total - pile.length) / total} label="Cards done" />
      <div className="mt-6 perspective-distant">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={turn} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.2 }}>
            <motion.button
              type="button"
              onClick={() => setOpen(!open)}
              aria-label={open ? "Show the question" : "Show the answer"}
              animate={{ rotateY: open ? 180 : 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              className="relative grid min-h-[46dvh] w-full transform-3d"
            >
              {[card.front, card.back].map((text, side) => (
                <span
                  key={side}
                  aria-hidden={open !== (side === 1)}
                  className={`col-start-1 row-start-1 grid place-items-center rounded-[32px] p-7 text-center backface-hidden ${
                    side ? "rotate-y-180 bg-ink text-bg" : "bg-wash"
                  }`}
                >
                  <StudyText text={text} className="text-[24px] leading-snug font-medium" />
                </span>
              ))}
            </motion.button>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="safe-bottom fixed inset-x-0 bottom-0 bg-bg px-5 pt-3">
        <div className="mx-auto grid max-w-2xl grid-cols-2 gap-2">
          {open ? (
            <>
              <Button look="soft" size="lg" onClick={() => answer(false)}>
                Not yet
              </Button>
              <Button size="lg" onClick={() => answer(true)}>
                I knew it
              </Button>
            </>
          ) : (
            <Button size="lg" className="col-span-2" onClick={() => setOpen(true)}>
              Show the answer
            </Button>
          )}
        </div>
      </div>
    </FocusScreen>
  );
}
