"use client";

import { useState } from "react";
import { SubjectIcon } from "../icons";
import { VisualReply } from "../visual-reply";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../shadcn/tabs";

const examples = [
  {
    id: "emaths",
    name: "Maths",
    question: "How do I spot a turning point?",
    hint: "Follow the curve from left to right. At the bottom it switches from falling to rising.",
    reply: `root = Answer([plot, quiz])
plot = Graph("A turning point", "x", "y", -1, 5, [Curve("y = (x − 2)²", "(x-2)^2")], [Mark("minimum", 2, 0)])
quiz = QuickCheck("What is the gradient at the minimum?", ["−2", "0", "2"], 1, "At x = 2 the tangent is horizontal. Its gradient is zero.")`,
  },
  {
    id: "chemistry",
    name: "Chemistry",
    question: "How many moles are in 36 g of water?",
    hint: "One mole of water weighs about 18 grams. Find how many groups of 18 fit into 36.",
    reply: `root = Answer([work, quiz])
work = Working("From grams to moles", [Step("Find the molar mass of water", "M = 2(1) + 16 = 18", "Two hydrogen atoms and one oxygen atom give us 18 g/mol."), Step("Divide the mass by the molar mass", "n = 36 / 18 = 2", "So 36 g of water contains 2 mol.")])
quiz = QuickCheck("How many moles are in 54 g of water?", ["2 mol", "3 mol", "4 mol"], 1, "54 divided by 18 gives 3 mol.")`,
  },
  {
    id: "economics",
    name: "Economics",
    question: "When does the demand curve shift?",
    hint: "Imagine your weekly allowance goes up. You can buy more waakye even though the price stays the same.",
    reply: `root = Answer([chart, quiz])
chart = Bars("Example · plates bought per week at GH₵10 each", "", ["Before", "After"], [2, 4])
quiz = QuickCheck("What explains the increase at the same price?", ["A fall in price", "A rise in demand", "A fall in demand"], 1, "At the same price, you want and can afford more. The demand curve shifts to the right.")`,
  },
];

export function Listen() {
  const [subject, setSubject] = useState("emaths");
  const selected = examples.find(e => e.id === subject)!;
  return (
    <section className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-32">
      <Tabs value={subject} onValueChange={setSubject} className="grid items-start gap-8 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <div className="min-w-0 lg:sticky lg:top-28">
          <p className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <span className="size-2.5 rounded-full bg-gold" />
            Interactive lesson
          </p>
          <h2 className="max-w-[14ch] text-[clamp(2.5rem,5vw,4.6rem)] leading-none tracking-[-0.035em]">
            Try a question with your tutor
          </h2>
          <TabsList
            aria-label="Choose a subject"
            className="mt-7 grid w-full max-w-sm grid-cols-3 rounded-2xl p-1 group-data-[orientation=horizontal]/tabs:h-auto"
          >
            {examples.map((e) => (
              <TabsTrigger key={e.id} value={e.id} className="min-h-14 flex-col rounded-xl px-0 text-xs sm:text-sm">
                <SubjectIcon id={e.id} className="size-5" />
                {e.name}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="mt-7">
            <p className="text-xl font-semibold">{selected.question}</p>
            <p className="mt-2 max-w-sm text-lg text-ink-2">{selected.hint}</p>
          </div>
        </div>
        {examples.map((e) => (
          <TabsContent key={e.id} value={e.id} className="min-w-0 rounded-[32px] bg-wash p-3 sm:p-5">
            <VisualReply text={e.reply} />
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
