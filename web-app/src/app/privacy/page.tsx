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
              <li>
                <strong className="text-ink">Optional Google Cloud setup access</strong> (scope:{" "}
                <code>https://www.googleapis.com/auth/cloud-platform</code>): requested only when you explicitly tap{" "}
                <strong className="text-ink">Allow</strong> to unlock the seven-day Gemini AI tutor trial.
              </li>
            </ul>
          </section>

          <section className="grid gap-3">
            <h2 className="text-[22px]">3. How we use Google Cloud &amp; Gemini API access</h2>
            <p className="text-ink-2">
              When you tap <strong className="text-ink">Allow</strong> on the consent screen, EduClass requests
              short-lived, online-only OAuth access (no refresh token is requested or stored). EduClass uses that
              temporary access strictly to:
            </p>
            <ol className="grid list-decimal gap-2 pl-5 text-ink-2">
              <li>List active Google Cloud projects you own.</li>
              <li>Verify that billing is disabled and the Gemini API (<code>generativelanguage.googleapis.com</code>) is enabled on your selected project.</li>
              <li>Create a single API key restricted exclusively to <code>generativelanguage.googleapis.com</code>.</li>
              <li>Verify that the new key works with the Gemini API (deleting it immediately if verification fails).</li>
            </ol>
            <p className="text-ink-2">
              The temporary OAuth setup token is kept only in an encrypted HttpOnly cookie for at most five minutes and
              is deleted immediately after key creation. The generated Gemini-only API key is encrypted with AES-256-GCM
              bound to your user ID and automatically erased from EduClass after seven days (168 hours), or immediately
              when you tap <strong className="text-ink">End trial early</strong> under <strong className="text-ink">You</strong>.
              Because no refresh token is retained, you can delete the key from your Google Cloud project at any time in{" "}
              <a className="underline" href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer">
                Google Cloud Credentials
              </a>
              .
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
            <h2 className="text-[22px]">Optional Grok access for adults</h2>
            <p className="text-ink-2">
              With your consent, EduClass exchanges an OpenRouter authorization code for a paid API key.
              The server encrypts it in a browser cookie restricted to this connection for up to seven days.
              Only questions you send in the Grok panel go through OpenRouter to xAI. EduClass requests
              zero data retention and excludes your profile, photos and other conversations.
              Disconnect or sign out to remove the local connection. To revoke the provider key, visit{" "}
              <a className="underline" href="https://openrouter.ai/settings/keys">OpenRouter key settings</a>.
            </p>
          </section>

          <section className="grid gap-3">
            <h2 className="text-[22px]">5. Data retention &amp; deletion</h2>
            <p className="text-ink-2">
              You can end your AI trial at any time under <strong className="text-ink">You</strong> to erase your
              encrypted Gemini key from EduClass immediately. You can delete your entire EduClass account—including all
              synced notes, files, lessons, progress, and trial records—at any time from{" "}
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
