import type { Metadata, Viewport } from "next";
import { EduClassProvider } from "@/lib/educlass-store";
import "./globals.css";

export const metadata: Metadata = {
  title: "EDUCLASS · Personal AI Study Workspace",
  description:
    "AI-powered study notebooks, exam prep mastery plans, interactive whiteboard, live classes, and collaborative study groups.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "EDUCLASS",
  },
};

export const viewport: Viewport = {
  themeColor: "#F6F2E9",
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
        <link rel="apple-touch-icon" href="/images/app_icon.png" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased selection:bg-[#B44722]/15 selection:text-[#1C1B19]">
        <EduClassProvider>{children}</EduClassProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{});});}`,
          }}
        />
      </body>
    </html>
  );
}
