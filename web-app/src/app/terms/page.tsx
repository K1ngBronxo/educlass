import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/ui";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of Service for using EduClass and its AI tutor.",
};

export default function TermsPage() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5 md:px-8">
          <Link href="/" aria-label="EduClass home">
            <Wordmark />
          </Link>
          <Link href="/privacy" className="text-[15px] font-medium text-ink-2 hover:text-ink">
            Privacy Policy
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
        <h1 className="text-[36px] md:text-[44px]">Terms of Service</h1>
        <p className="mt-2 text-[15px] text-ink-2">Last updated: December 30, 2026</p>

        <div className="mt-8 grid gap-8 text-[16px] leading-relaxed text-ink">
          <section className="grid gap-3">
            <h2 className="text-[22px]">1. Using EduClass</h2>
            <p className="text-ink-2">
              EduClass provides study tools, practice quizzes, and an AI tutor for educational use. By signing in or
              using EduClass, you agree to use the service lawfully and respectfully and not to abuse automated
              endpoints, share harmful content, or impersonate others.
            </p>
          </section>

          <section className="grid gap-3">
            <h2 className="text-[22px]">2. AI Tutor &amp; Google Cloud trial</h2>
            <p className="text-ink-2">
              When trial mode is active, unlocking the AI tutor requires your explicit approval to create a
              Gemini-only API key inside a Google Cloud project that you own with billing disabled and the Gemini API
              enabled. You are responsible for ensuring you meet Google&apos;s eligibility requirements and{" "}
              <a className="underline" href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
                Gemini API Terms of Service
              </a>
              , and for keeping billing turned off on that project to avoid Google Cloud charges.
            </p>
            <p className="text-ink-2">
              EduClass erases its encrypted copy of the key after seven days or when you end the trial early. You remain
              responsible for deleting the key inside{" "}
              <a className="underline" href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer">
                Google Cloud Credentials
              </a>{" "}
              when you no longer need it.
            </p>
          </section>

          <section className="grid gap-3">
            <h2 className="text-[22px]">3. Educational accuracy</h2>
            <p className="text-ink-2">
              AI-generated explanations and practice questions can occasionally contain mistakes. Always verify important
              exam content with your teacher, textbooks, and official syllabus.
            </p>
          </section>

          <section className="grid gap-3">
            <h2 className="text-[22px]">4. Privacy &amp; account deletion</h2>
            <p className="text-ink-2">
              Your data is handled as described in our{" "}
              <Link href="/privacy" className="underline">
                Privacy Policy
              </Link>
              . You can delete your account and all associated data at any time from{" "}
              <strong className="text-ink">You → Delete my account</strong>.
            </p>
          </section>

          <section className="grid gap-3">
            <h2 className="text-[22px]">5. Contact</h2>
            <p className="text-ink-2">
              Questions about these terms? Email{" "}
              <a className="underline" href="mailto:brianbronxo000@gmail.com">
                brianbronxo000@gmail.com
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
