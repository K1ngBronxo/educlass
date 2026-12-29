import type { Metadata } from "next";
import { EduClassProvider } from "@/lib/educlass-store";
import "./globals.css";

export const metadata: Metadata = {
  title: "EDUCLASS · Study Workspace for SHS Students",
  description:
    "AI-powered study notebooks, live classes, downloadable PDF packs, timed WASSCE quizzes, and collaborative study groups in one calm workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased bg-[#F6F2E9] text-[#1C1B19]">
        <EduClassProvider>{children}</EduClassProvider>
      </body>
    </html>
  );
}
