# EduClass redesign

## Why

The app looked like a generic SaaS dashboard and behaved like a demo. When the AI call failed it silently returned pre-written filler, so students were quizzed on things they had never mentioned. Thirteen pages competed for attention, and several (news, friends, groups, leaderboards) showed invented or single-browser data.

## What it is now

One loop: **EduClass learns about you, you bring your notes, it builds a path to your exam, and it teaches you topic by topic.**

| Screen | Job |
| --- | --- |
| Onboarding | One question at a time: name, class, subjects, how each feels, exam date, what is hardest, your notes |
| Today | One next thing to do, with the reason it was chosen, then the rest of the path |
| Lesson | Four stages: talk about what you know, learn it, try it, check it |
| Tutor | Open questions and photos of problems |
| Library | Your PDFs, photos and notes, each broken into topics |
| Practice | Quizzes and cards, only on topics you have started |
| You | What EduClass knows about you, editable, plus real progress |

## Rules

- No invented content. If the AI is unavailable the screen says so and offers a retry.
- Never quiz a student on a topic before a lesson or their own notes have introduced it.
- Every recommendation shows its reason, taken from the student's own data.
- The order of the path is calculated (`src/lib/path.ts`), not guessed by the model. The model teaches, writes questions and reads notes.
- Pure white and pure black, in light and dark. Greys do the rest. The only colour is a quiet green or red on a marked answer.
- Motion uses transform and opacity only, and respects reduced motion.

## Data

Local first. Every item is a record (`kind`, `id`, `data`, `updatedAt`) saved on the device per student and synced to Convex when it is configured. Newest write wins. Without Convex, students can use Google or start without an account, and the app says their work stays on that device.

## Removed

Edu News (invented headlines), Friends, Groups, Assigned Classes and quiz leaderboards (never left the browser), the video list (unverified attributions), "100 trial credits" (a counter with nothing behind it), and the old Convex functions (they depended on a package that was never installed). All remain in git history.
