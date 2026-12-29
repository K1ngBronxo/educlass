"use client";

import { useParams } from "next/navigation";
import { FocusScreen } from "@/components/focus-screen";
import { BeatTheClock, MatchUp, SwipeGame } from "@/components/games";
import { LinkButton } from "@/components/ui";

const GAMES = {
  swipe: { title: "Right or wrong", play: SwipeGame },
  clock: { title: "Beat the clock", play: BeatTheClock },
  match: { title: "Match up", play: MatchUp },
};

export default function GamePage() {
  const { game } = useParams<{ game: string }>();
  const found = Object.hasOwn(GAMES, game) ? GAMES[game as keyof typeof GAMES] : null;
  if (!found) {
    return (
      <FocusScreen title="Games">
        <h2 className="mb-6 text-[30px]">That game is not here</h2>
        <LinkButton href="/app/practice">Back to practice</LinkButton>
      </FocusScreen>
    );
  }
  return (
    <FocusScreen title={found.title}>
      <found.play />
    </FocusScreen>
  );
}
