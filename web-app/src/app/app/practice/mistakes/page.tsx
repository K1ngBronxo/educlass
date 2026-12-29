"use client";

import { useState } from "react";
import { FocusScreen } from "@/components/focus-screen";
import { Quiz } from "@/components/quiz";
import { LinkButton } from "@/components/ui";
import { vault } from "@/lib/vault";

const ROUND = 10;

export default function MistakesPage() {
  const [round] = useState(() =>
    vault
      .all("attempt")
      .filter((a) => a.chosen !== a.answer && !a.fixed)
      .sort((a, b) => a.at - b.at)
      .slice(0, ROUND),
  );
  const [fixed, setFixed] = useState<number | null>(round.length ? null : 0);

  return (
    <FocusScreen title="Questions you missed">
      {fixed === null ? (
        <Quiz
          questions={round}
          onAnswer={(q, chosen) => {
            if (chosen === q.answer) vault.patch("attempt", q.id, { fixed: true });
          }}
          onDone={(answers) => setFixed(answers.filter((a, i) => a === round[i].answer).length)}
        />
      ) : (
        <div className="pt-6">
          <h2 className="text-[34px]">{round.length ? `You fixed ${fixed} of ${round.length}` : "Nothing left to fix"}</h2>
          <p className="mt-2 mb-7 text-[18px] text-ink-2">
            {fixed < round.length ? "The rest will stay here until you get them right." : "Every one of these is now off your list."}
          </p>
          <LinkButton href="/app/practice" size="lg">
            Done
          </LinkButton>
        </div>
      )}
    </FocusScreen>
  );
}
