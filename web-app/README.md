# EDUCLASS Web SaaS (`web-app/`)

Next.js 16 + Convex + Convex Auth + Gemini Helium (`@google/genai`) SaaS web application for Ghanaian Senior High School (SHS) students.

## Deploy to Vercel + Convex (3 Steps)

1. **Initialize Convex Cloud** (from `web-app/`):
   ```bash
   npx convex dev
   ```
   Copy `NEXT_PUBLIC_CONVEX_URL` and set `GEMINI_API_KEY` (plus optional `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET`) in **Convex Dashboard → Environment Variables**.

2. **Import on Vercel**:
   - Connect `K1ngBronxo/educlass` on [vercel.com/new](https://vercel.com/new).
   - Set **Root Directory** to `web-app`.
   - Set **Build Command** to `npx convex deploy --cmd 'npm run build'` (or `npm run build` for instant preview).
   - Add environment variables: `CONVEX_DEPLOY_KEY`, `NEXT_PUBLIC_CONVEX_URL`, and `GEMINI_API_KEY`.

3. **Run Locally**:
   ```bash
   npm install
   npm run dev
   ```
