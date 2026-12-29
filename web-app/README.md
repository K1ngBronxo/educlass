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

| Setting | Without it |
| --- | --- |
| `AUTH_SECRET` | Sign-in does not work in production |
| `TRIAL_SECRET` | Only needed with `GEMINI_TRIAL=true` |
| `GEMINI_API_KEY` | The app opens, but the tutor says it is switched off |
| `THESYS_API_KEY` | The tutor chat answers in plain text instead of drawing graphs, tables and working |
| `OPENUI_MODEL` | The tutor chat uses `google/gemini-4-hydrogen-free`, which has a limited quota |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | No Google button |
| `NEXT_PUBLIC_CONVEX_URL`, `BACKEND_SECRET` | No email accounts, and work stays on one device |

## Deploy on Vercel with Convex

1. Import the repository on Vercel and set **Root Directory** to `web-app`.
2. Add the settings above in Vercel.
3. In the Convex dashboard, add `BACKEND_SECRET` with the same value.
4. Add `CONVEX_DEPLOY_KEY` in Vercel and set the build command to `npx convex deploy --cmd 'npm run build'`.

Browsers never talk to Convex. The Next.js server does, using `BACKEND_SECRET`.

## Seven-day Gemini trial

Trial mode is off by default. Setting `GEMINI_TRIAL=true` turns it on. It then disables shared Gemini and Thesys use for all tutor and study requests. Only Google accounts with an active trial can use AI. Other study features remain available.

**Before deployment** check [Gemini API terms](https://ai.google.dev/gemini-api/terms), particularly age restrictions, permitted audiences, regional eligibility and unpaid-service data use. Educlass serves school students. Do not launch for an ineligible audience or send sensitive student data. The bridge does not verify age. Google sets quota and model availability. Seven days refers to Educlass access and grants no Google credits.

1. Set the production HTTPS origin in `NEXT_PUBLIC_SITE_URL`, configure Google sign-in, and register an additional redirect URI at `<origin>/api/trial`. Configure the OAuth consent screen for `openid` and `https://www.googleapis.com/auth/cloud-platform`. This is broad Cloud access. Use test users during development and complete Google's required verification before release.
2. Configure Cloud Resource Manager, Cloud Billing, Service Usage and API Keys APIs in the OAuth project. Test with an existing project whose owner has permission to check billing, inspect services and manage keys. Gemini must already be enabled and billing disconnected. The bridge never enables services or billing. It lists up to 100 visible projects.
3. Deploy the Convex schema and functions. Set the server secrets and URL above. Generate a separate `TRIAL_SECRET` with `openssl rand -hex 32`. Keep it stable and private. Set `GEMINI_MODEL` to a model available on the free tier supporting the app's Interactions API calls.
4. Sign in, finish onboarding, then choose **Connect Gemini** on Today or You. Review Google access, choose a project and approve key creation. Test both chat and quiz generation. Confirm a second account has no access. End the trial from You and confirm AI requests are denied.

The server requests online OAuth access only. An encrypted HttpOnly setup cookie lasts five minutes. Google consent can remain on the account. A successful model metadata lookup verifies the generated key before storage but cannot guarantee generation quota. Billing is checked at setup only. Enabling it later may cause charges.

Convex holds one authenticated, encrypted key per Google user outside study sync. Access stops after 168 hours or early termination. A scheduled mutation erases the ciphertext, retaining the user ID and expiry to prevent repeat trials. No refresh token is retained to delete the Google-side key. Delete **Educlass seven-day trial** in [Cloud credentials](https://console.cloud.google.com/apis/credentials) after use or an interrupted setup. Failed verification attempts immediate cleanup when possible.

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

A signed-in teacher can open My classrooms on Today, create a subject group and share the G-code from People. Students and parents enter it in Together. Invite links grant ordinary group access to anyone holding them. Only admins see the code and can replace it. Removing someone rotates the main code and removes them from subgroups. Teacher and parent labels are self-declared. They never grant access to another account's private study records.

The board shows the latest 30 discussions with up to 30 replies each. Members can review excerpts before publishing and save shared notes to their libraries. Reports hide content for the reporter and flag it for group admins. Friend matching shares only mutually selected subjects with accepted friends.

Deploy the updated Convex schema, including the messages.by_board index, and functions with the web build. Run `npm test` for the in-memory Convex access tests and `npx tsc -p convex` for backend types.

## Classroom dashboard and competition centre

Teachers open Together, create a classroom and select Dashboard. Individual registration codes expire after seven days and can be used once. The class code still supports group enrolment. For individual invitations, keep the general code private. Uploaded files are converted to editable text before posting. The reading limit is 30,000 characters. The dashboard summarises the latest 40 posts and flags graded averages below 60% or missing work past its deadline. Parents can read assignments without seeing student submissions.

Practice and You link to the competition centre. The same five questions per subject run from Monday UTC. Each account can play twice. A completed round earns 20 XP plus four per best correct answer, with ten bonus XP for improvement or a perfect first round. A weekly challenge counts in the month it was first played. Only opted-in aliases are ranked. School teams use the school selected in the profile and its directory region. This is a friendly competition with self-reported school affiliation. Practice XP on the profile is separate from competition XP.

Deploy Convex alongside Next.js. Run `npm test`, `npx tsc -p convex` and `npm run build` before release.
