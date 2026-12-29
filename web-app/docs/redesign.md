# EduClass redesign

## Why

The app looked like a generic SaaS dashboard and behaved like a demo. When the AI call failed it silently returned pre-written filler, so students were quizzed on things they had never mentioned. Thirteen pages competed for attention, and several (news, friends, groups, leaderboards) showed invented or single-browser data.

## What it is now

One loop: **EduClass learns about you, you bring your notes, it builds a path to your exam, and it teaches you topic by topic.**

| Screen | Job |
| --- | --- |
| Onboarding | No sign-up first. Four short chapters, one question at a time, while a study plan sheet fills in beside them. The account comes last, when the plan is ready |
| Today | One next thing to do, with the reason it was chosen, then the rest of the path |
| Lesson | Four stages: talk about what you know, learn it, try it, check it |
| Tutor | Open questions and photos of problems. Replies can include graphs, working, tables, bars, processes and a quick check |
| Library | Your PDFs, photos and notes, each broken into topics |
| Practice | Quizzes and cards, only on topics you have started |
| You | What EduClass knows about you, editable, plus real progress |

## Rules

- No invented content. If the AI is unavailable the screen says so and offers a retry.
- Never quiz a student on a topic before a lesson or their own notes have introduced it.
- Every recommendation shows its reason, taken from the student's own data.
- The order of the path is calculated (`src/lib/path.ts`), not guessed by the model. The model teaches, writes questions and reads notes.
- Black, white and one gold (`--gold`), in light and dark. Gold is for small things: inside an icon, progress, the line to remember. It never carries text or meaning alone. Green and red only mark an answer.
- Icons are Phosphor (MIT), all from `src/components/icons.tsx`: solid lines for controls, two-tone for pictures. Every subject has its own.
- Motion uses transform and opacity only, and respects reduced motion.

## Onboarding

- `src/app/onboarding/page.tsx` holds the steps; the controls are in `src/components/onboarding`. A quiet guest session starts on arrival so answers and notes save.
- Every answer is used: by the tutor's instructions (`src/lib/server/prompts.ts`), the path, or the Today page. "Where did you hear about us" is the one exception; it is only stored.
- Parents answer about their child. Teachers get a shorter set and are spoken to as colleagues.
- Schools are in `src/data/schools.json`, taken from the 2020 CSSPS school selection register (public and private). Schools opened since then may be missing, so any name can be typed in.
- No ratings, testimonials or promised results until there are real ones.
- Dates are chosen with `src/components/date-picker.tsx`, never the browser's own date box: a desk calendar page that tears off, a month to swipe with the study days in gold, and a zoom out to twelve months.
- Light and dark are changed by sliding (`src/components/theme-switch.tsx`). The new mode opens in a circle from the button (`src/lib/reveal.ts`) and follows the finger both ways. Never animate the colour variables: that repaints the whole page on every frame.
- Sounds are made in the browser (`src/lib/sound.ts`) and can be switched off.

## Visual replies

- The open tutor chat uses OpenUI. The model may only use the components in `src/lib/openui.tsx`, drawn by `src/components/visuals.tsx` in our own style. Rules for using them are in `src/lib/prompt-options.ts`.
- After changing a component run `npm run openui` to rewrite `src/lib/openui.spec.json`. Saved replies store positions, not names: add props at the end, never reorder.
- `src/lib/server/openui.ts` calls OpenUI Gateway. If it fails or has no key, the chat answers in text through Gemini. Lessons, plans, notes and questions always use Gemini.
- Graph formulas are read by `src/lib/formula.ts` and never run as code.

## Data

Local first. Every item is a record (`kind`, `id`, `data`, `updatedAt`) saved on the device per student and synced to Convex when it is configured. Newest write wins. Without Convex, students can use Google or start without an account, and the app says their work stays on that device.

## Removed

Edu News (invented headlines), Friends, Groups, Assigned Classes and quiz leaderboards (never left the browser), the video list (unverified attributions), "100 trial credits" (a counter with nothing behind it), and the old Convex functions (they depended on a package that was never installed). All remain in git history.
