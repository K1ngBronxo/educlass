# EduClass web app

A study tutor for SHS students in Ghana. It learns about the student, reads their notes, builds a path to their exam and teaches one topic at a time. The design is explained in [docs/redesign.md](docs/redesign.md).

## Run it

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

`npm test` checks the study path and the AI output checks. `npm run build` makes the production build.

## Settings

Every setting is described in `.env.example`.

The Tutor and study tools select stable Gemini Flash models that the connected project lists for text generation. Text chat starts with the newest Flash-Lite, with separate timing histories for quick questions and longer explanations. Photos and structured study tasks start with the newest full Flash. Each warm server ranks later requests by recent response times and failures for that credential and task. When discovery fails, the router uses the last known catalogue or Google's rolling Flash aliases. Key verification starts with `gemini-flash-latest`.

Chat can try up to three models before the first visible text. Structured tasks can try two per batch. These are sequential attempts using the same credential. Google may count cancelled attempts toward quota. A project-wide limit, refusal or permission error stops generation. Warm-up requests never generate text.

| Setting | Without it |
| --- | --- |
| `AUTH_SECRET` | Sign-in does not work in production |
| `GEMINI_API_KEY` | The app opens, but the tutor says it is switched off |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | No Google button |
| `NEXT_PUBLIC_CONVEX_URL`, `BACKEND_SECRET` | No email accounts, and work stays on one device |
| `OWNER_EMAILS` | Nobody can approve schools |

## Deploy on Vercel with Convex

1. Import the repository on Vercel and set **Root Directory** to `web-app`.
2. Add the settings above in Vercel.
3. In the Convex dashboard, add `BACKEND_SECRET` with the same value.
4. Add `CONVEX_DEPLOY_KEY` in Vercel and set the build command to `npx convex deploy --cmd 'npm run build'`.

Browsers never talk to Convex. The Next.js server does, using `BACKEND_SECRET`.

## Google sign-in and Gemini

Register only `<origin>/api/auth/google/callback` for sign-in and use the same HTTPS origin for `NEXT_PUBLIC_SITE_URL`. Sign-in requests openid, email and profile. Remove the former Cloud Platform scope from the OAuth consent configuration if no other application uses it. Student projects and trial secrets are no longer used. Set `GEMINI_API_KEY` on the server and monitor project-wide quota and costs.

## Together, games, news, videos and books

| Part | Where | Needs Convex |
| --- | --- | --- |
| Games (right or wrong, beat the clock, match up) | `components/games.tsx`, rules in `lib/games.ts` | No |
| Edu News GH | `api/news`, `lib/news.ts` | No |
| Video search and free textbooks | `components/library-extra.tsx`, `data/books.ts` | No |
| Friends, groups, sub-groups, chat, classes | `convex/together.ts`, `lib/server/together.ts` | Yes |
| Live quiz | same, page `app/quiz` | Yes |

- Games and live quizzes only use topics the student has started.
- Friends and groups are joined with a code or an invite link. There is no search for people, on purpose: most users are under 18.
- The server decides everything about permissions. A class link is hidden until an admin starts the class, and quiz answers are hidden until the question closes. Only Google Meet, Zoom and Microsoft Teams links are accepted.
- News shows headlines only and links to the publisher. Books link to OpenStax's own files. We do not copy either.

## Schools, programmes and starter notes

`src/lib/subjects.ts` holds both kinds of school: SHS/SHTS and technical institutes, each with its own forms, programmes and subjects. A person's subjects are the ones they chose plus everything on their programme (`mySubjects`). Starter notes and books in the Library show only those. To add starter notes, add a pack to `src/data/starter.ts`; use `alsoFor` when another subject teaches the same thing.

## Together study board

A signed-in teacher can open My classrooms on Today, create a subject group and share the G-code from People. Students and parents enter it in Together. Invite links grant ordinary group access to anyone holding them. Only admins see the code and can replace it. Removing someone rotates the main code and removes them from subgroups. Roles never grant access to another account's private study records.

The board shows the latest 30 discussions with up to 30 replies each. Members can review excerpts before publishing and save shared notes to their libraries. Reports hide content for the reporter and flag it for group admins. Friend matching shares only mutually selected subjects with accepted friends.

Deploy the updated Convex schema, including the messages.by_board index, and functions with the web build. Run `npm test` for the in-memory Convex access tests and `npx tsc -p convex` for backend types.

## Teacher dashboard

A teacher opens Together, creates a classroom and lands on five views: Overview, Work, Grades, Students and Files. The numbers are worked out in the browser by `src/lib/gradebook.ts` from one query (`coursework`), which covers the latest 40 pieces of work. "Needs you" means an average under 60%, work past its deadline, or marks that fell by 15 points or more. Individual registration codes work once and expire after seven days. `src/lib/report.ts` makes the PDF reports and the spreadsheet on the device, so no marks are sent anywhere to be turned into a file.

## Files

Originals are kept in Convex File Storage (`convex/files.ts`). The browser asks `api/files` for a one-time upload address, sends the file there, then asks the server to check it. A file is only visible after its first bytes match its type. Downloads go through `api/files/[id]`, which checks access every time. The storage address is never given out.

- 5 MB per file, 50 MB per class, 100 MB per person. Convex plans have their own storage and bandwidth limits.
- In a teacher's class only admins add files. In a study group any student member can.
- A daily job removes uploads that were started and never finished.

## Schools and families

- Someone asks to set up a school on the Your school page. **The people who run EduClass check it by hand**, by contacting the school. There is no connection to any government register, and the app never says there is.
- Set `OWNER_EMAILS` (comma separated) to the Google addresses allowed to approve schools. Only a Google sign-in counts. Without it nobody can approve.
- A school's administrator gets a staff code and approves each teacher. Classes by approved teachers show the school's name. All others say "School not checked".
- A student makes a family code for one parent and then agrees to the request. The parent sees marks, feedback and missing work, never the student's answers, chats or lessons. Either side can end it.

## Avatars and themes

`src/lib/avatar.ts` lists the parts and what unlocks them. `src/components/face.tsx` draws them. All of it is original vector art. The server checks that locked parts were earned. People cannot use their own photo, on purpose: most users are under 18.

Black, white and gold is the default look. The others in Themes only apply inside the app, never to the landing page or onboarding.

## Adding to the home screen

On phones a card offers to add EduClass soon after it opens (`src/components/install-app.tsx`, rules in `src/lib/install.ts`). Android browsers that allow it show their own install question in one tap. Apple gives websites no such button, so iPhones get the steps instead. "Not now" is remembered for a week, and the You page always has the option.

## Competition centre

Six subjects, five questions each, the same for everyone from Monday UTC. Questions live in `convex/challenges.ts` and `convex/bank.ts` and are marked on the server. Each account can play a subject twice a week. A finished round earns 20 XP, plus four per right answer in the best round, ten for improving or a perfect first round, and five for beating the player's own usual score. Rankings are opt-in and show a made-up name. The school on a ranking is the one the player chose, so it is a friendly competition, not proof of enrolment.

## Deleting an account

You, then Delete my account, removes the account and everything in it (`convex/account.ts`).

Deploy Convex alongside Next.js. Run `npm test`, `npx tsc -p convex` and `npm run build` before release.
