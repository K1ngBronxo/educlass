import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/ui";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How EduClass collects, uses, protects, and deletes your account and Google API data.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5 md:px-8">
          <Link href="/" aria-label="EduClass home">
            <Wordmark />
          </Link>
          <Link href="/terms" className="text-[15px] font-medium text-ink-2 hover:text-ink">
            Terms of Service
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
        <h1 className="text-[36px] md:text-[44px]">Privacy Policy</h1>
        <p className="mt-2 text-[15px] text-ink-2">Last updated: December 30, 2026</p>

        <div className="mt-8 grid gap-8 text-[16px] leading-relaxed text-ink">
          <section className="grid gap-3">
            <h2 className="text-[22px]">1. Who we are</h2>
            <p className="text-ink-2">
              EduClass (<a className="underline" href="https://educlass-eta.vercel.app">educlass-eta.vercel.app</a>) is
              a study tutor built for Senior High School and technical institute students preparing for exams. For any
              privacy or data-deletion questions, contact{" "}
              <a className="underline" href="mailto:brianbronxo000@gmail.com">
                brianbronxo000@gmail.com
              </a>
              .
            </p>
          </section>

          <section className="grid gap-3">
            <h2 className="text-[22px]">2. Information we collect</h2>
            <ul className="grid list-disc gap-2 pl-5 text-ink-2">
              <li>
                <strong className="text-ink">Google Sign-In account data</strong> (scopes: <code>openid</code>,{" "}
                <code>email</code>, <code>profile</code>): your verified email address, display name, and a
                deterministic user identifier derived from your Google account ID so your study progress stays linked to
                your account.
              </li>
              <li>
                <strong className="text-ink">Study data you provide:</strong> your selected subjects, exam date, study
                notes, lessons, practice answers, and optional classroom/group activity.
              </li>
            </ul>
          </section>

          <section className="grid gap-3">
            <h2 className="text-[22px]">3. How Gemini works</h2>
            <p className="text-ink-2">
              EduClass uses its own server-side key to send your study requests to Google Gemini. Requests can include
              questions, chat history, study profile details, notes and photos relevant to the task.
              Signing in does not give EduClass access to manage your Google Cloud projects.
            </p>
            <p className="text-ink-2">
              Keys from the former trial are no longer used. EduClass clears its encrypted copy within seven days of
              creation. You can delete the original key in{" "}
              <a className="underline" href="https://console.cloud.google.com/apis/credentials">Google Cloud Credentials</a>.
            </p>
          </section>

          <section className="grid gap-3">
            <h2 className="text-[22px]">4. Google API Services User Data Policy (Limited Use)</h2>
            <p className="text-ink-2">
              EduClass&apos;s use and transfer to any other app of information received from Google APIs adheres to the{" "}
              <a
                className="underline"
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noreferrer"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements. We never sell Google user data, never use it for advertising,
              and never use Google user data to train generalized AI or machine-learning models.
            </p>
          </section>

          <section className="grid gap-3">
            <h2 className="text-[22px]">5. Data retention &amp; deletion</h2>
            <p className="text-ink-2">
              You can delete your account and synced notes, files, lessons and progress from{" "}
              <strong className="text-ink">You → Delete my account</strong>, or by emailing{" "}
              <a className="underline" href="mailto:brianbronxo000@gmail.com">
                brianbronxo000@gmail.com
              </a>
              . You can also revoke EduClass&apos;s Google permissions at{" "}
              <a className="underline" href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer">
                myaccount.google.com/permissions
              </a>
              .
            </p>
          </section>
        </div>

        <footer className="mt-14 border-t border-line pt-6 text-[15px] text-ink-2">
          <Link href="/" className="underline">
            Back to EduClass
          </Link>
        </footer>
      </main>
    </div>
  );
}
