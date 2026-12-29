"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, SubjectIcon } from "@/components/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DatePicker, daysAway } from "@/components/date-picker";
import { Opening } from "@/components/landing/opening";
import { StudyText } from "@/components/study-text";
import { ThemeSwitch } from "@/components/theme-switch";
import { Button, Choice, LinkButton, Wordmark } from "@/components/ui";
import { daysToExam } from "@/lib/path";
import { useProfile, useSession } from "@/lib/session";

const EXAMPLES = [
  {
    id: "emaths",
    subject: "Elective Maths",
    said: "I can differentiate but I don't know what to do when they ask for turning points.",
    reply:
      "Good, then the hard part is already behind you. A turning point is where the curve stops going up and starts coming down, or the other way round. What do you think the gradient is at that exact spot?",
  },
  {
    id: "chemistry",
    subject: "Chemistry",
    said: "The mole. I just memorise the formula and hope.",
    reply:
      "Let us drop the formula for now. When you buy a crate of eggs, you say \"one crate\" instead of counting to 30. A mole is the chemist's crate. So if a crate is 30 eggs, how many eggs are in 2.5 crates?",
  },
  {
    id: "economics",
    subject: "Economics",
    said: "I mix up movement along the curve and a shift of the curve.",
    reply:
      "Many people do, and one question settles it. Think of waakye. If the seller raises the price, you buy less. If your pocket money goes up, you buy more at the same price. Which of those two changes has nothing to do with the price itself?",
  },
];

const STEPS = [
  {
    title: "It asks what you know",
    text: "Before teaching anything, your tutor finds out where you are. Saying \"I know nothing about this\" is a fine answer.",
    show: (
      <div className="grid gap-4">
        <StudyText text="Projectile motion is what happens when you throw something and gravity takes over. What do you remember about it from class?" />
        <p className="max-w-[80%] justify-self-end rounded-3xl rounded-br-lg bg-wash px-4 py-2.5">only that there is an angle</p>
      </div>
    ),
  },
  {
    title: "It teaches from your notes",
    text: "Small steps, plain English, and a question after each one. If you get lost, it explains another way.",
    show: (
      <StudyText
        text={"Split the throw into two motions that do not affect each other.\n\n$$u_x = u\\cos\\theta \\qquad u_y = u\\sin\\theta$$\n\nSideways, nothing slows it down. Upwards, gravity does. Which one decides how long it stays in the air?"}
      />
    ),
  },
  {
    title: "You try, it watches",
    text: "You work the problem. When something goes wrong, it points to the line where it happened.",
    show: (
      <div className="grid gap-4">
        <p className="max-w-[80%] justify-self-end rounded-3xl rounded-br-lg bg-wash px-4 py-2.5">T = 20 × 0.5 / 10 = 1 s</p>
        <StudyText text="Your $u\sin\theta$ is right. That gives the time to reach the top. What still has to happen before the ball lands?" />
      </div>
    ),
  },
  {
    title: "Then it checks",
    text: "A few questions on what you just covered. What you miss comes back tomorrow. What you know comes back later.",
    show: (
      <div className="grid gap-2">
        <p className="mb-1 font-medium">At the highest point, the vertical velocity is</p>
        {["equal to u", "zero", "at its greatest"].map((o, i) => (
          <p key={o} className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 ${i === 1 ? "border-yes bg-yes-wash" : "border-line"}`}>
            {o}
            {i === 1 && <Check className="size-5 text-yes" aria-label="Correct" />}
          </p>
        ))}
      </div>
    ),
  },
];

export default function LandingPage() {
  const { session } = useSession();
  const { onboarded } = useProfile();
  const startHref = session && onboarded ? "/app" : "/onboarding";
  const [past, setPast] = useState(false);
  const main = useRef<HTMLElement>(null);

  // Over the opening scene the header floats. Over text it needs a solid ground.
  useEffect(() => {
    const opening = main.current?.firstElementChild;
    if (!opening) return;
    const seen = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    seen.observe(opening);
    return () => seen.disconnect();
  }, []);

  return (
    <div>
      <header className={`fixed inset-x-0 top-0 z-40 ${past ? "bg-bg" : ""}`}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
          <Link href="/" aria-label="EduClass home" className="rounded-full bg-bg py-1.5 pr-3">
            <Wordmark />
          </Link>
          <LinkButton href={session ? startHref : "/auth"} look="soft">
            {session && onboarded ? "Open EduClass" : session ? "Carry on" : "Sign in"}
          </LinkButton>
        </div>
      </header>

      <main ref={main}>
        <Opening startHref={startHref} />
        <Listen />
        <Lesson />
        <ExamDate startHref={startHref} />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-5 py-8 md:px-8">
          <p className="text-[15px] text-ink-2">EduClass. Made in Ghana for SHS students.</p>
          <ThemeSwitch />
        </div>
      </footer>
    </div>
  );
}

function Listen() {
  const [at, setAt] = useState(0);
  const example = EXAMPLES[at];
  return (
    <section className="mx-auto max-w-6xl px-5 py-24 md:px-8 md:py-40">
      <h2 className="max-w-[16ch] text-[clamp(2.4rem,5.4vw,4.8rem)] leading-none tracking-[-0.03em]">It starts by listening to you</h2>
      <div className="mt-10 grid gap-10 md:mt-16 md:grid-cols-[260px_minmax(0,1fr)] md:gap-20">
        <div>
          <p className="mb-3 font-medium">Which one gives you trouble?</p>
          <div className="flex flex-wrap gap-2 md:flex-col md:items-stretch">
            {EXAMPLES.map((e, i) => (
              <Choice key={e.subject} on={i === at} onClick={() => setAt(i)} className="md:text-left">
                <span className="flex items-center gap-2.5">
                  <SubjectIcon id={e.id} />
                  {e.subject}
                </span>
              </Choice>
            ))}
          </div>
        </div>
        <div className="min-h-[340px] md:min-h-[300px]" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={at} exit={{ opacity: 0, transition: { duration: 0.12 } }} className="grid gap-6 text-[19px] md:text-[23px]">
              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-[34ch] justify-self-end rounded-[28px] rounded-br-lg bg-ink px-6 py-4 text-bg"
              >
                {example.said}
              </motion.p>
              <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.35, duration: 0.45 } }} className="max-w-[46ch]">
                {example.reply}
              </motion.p>
              <p className="text-[15px] text-ink-2">An example of how a lesson opens.</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Lesson() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-24 md:grid md:grid-cols-2 md:gap-20 md:px-8 md:py-40">
        <div className="mb-14 md:mb-0">
          <div className="md:sticky md:top-[30vh]">
            <h2 className="max-w-[12ch] text-[clamp(2.4rem,5.4vw,4.8rem)] leading-none tracking-[-0.03em]">Never a quiz out of nowhere</h2>
            <p className="mt-5 max-w-[38ch] text-[18px] text-ink-2 md:text-[20px]">
              Every lesson follows the same calm order, so you are only tested on what you have been taught.
            </p>
          </div>
        </div>
        <ol className="grid gap-20 md:gap-[22vh] md:py-[8vh]">
          {STEPS.map((s) => (
            <li key={s.title}>
              <h3 className="text-[28px] md:text-[34px]">{s.title}</h3>
              <p className="mt-2 mb-6 max-w-[44ch] text-[17px] text-ink-2">{s.text}</p>
              <motion.div
                initial={{ clipPath: "inset(0% 0% 100% 0% round 28px)" }}
                whileInView={{ clipPath: "inset(0% 0% 0% 0% round 28px)" }}
                viewport={{ once: true, margin: "0px 0px -18% 0px" }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-[28px] border border-line p-6 text-[17px] md:p-8"
              >
                {s.show}
              </motion.div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function ExamDate({ startHref }: { startHref: string }) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const days = daysToExam({ examDate: date });
  return (
    <section className="border-t border-line">
      <form
        className="mx-auto max-w-3xl px-5 py-24 text-center md:py-36"
        onSubmit={(e) => {
          e.preventDefault();
          if (days !== null) sessionStorage.setItem("educlass:exam", date);
          router.push(startHref);
        }}
      >
        {/* Room for two lines on a phone, so choosing a day never moves the calendar. */}
        <h2 className="grid min-h-[2lh] items-end text-[clamp(2.6rem,6.4vw,5.6rem)] leading-none tracking-[-0.03em] md:min-h-0">
          {days === null ? "When is your exam?" : days === 0 ? "It is today." : `${daysAway(days)}.`}
        </h2>
        <div className="mx-auto mt-12 max-w-md md:mt-16 md:max-w-none">
          <DatePicker value={date} onChange={setDate} count={false} />
        </div>
        <Button type="submit" size="lg" className="mt-8 w-full max-w-md md:mt-10 md:w-auto md:min-w-64">
          {days === null ? "Start learning" : "Plan my days"}
        </Button>
      </form>
    </section>
  );
}
