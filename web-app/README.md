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
