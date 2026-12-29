import type { Metadata, Viewport } from "next";
import { Gabarito, Instrument_Sans } from "next/font/google";
import { MotionProvider } from "@/components/motion";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

const head = Gabarito({ subsets: ["latin"], variable: "--font-head", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: "EduClass, a study tutor for SHS students", template: "%s | EduClass" },
  description:
    "Bring your notes and your exam date. EduClass builds your path to the WASSCE and teaches you one topic at a time.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/images/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "EduClass" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

// Runs before first paint so a dark mode student never sees a white flash, and again if the device changes mode.
const THEME = `(function(){var q=matchMedia("(prefers-color-scheme: dark)");function f(){try{var t=localStorage.getItem("educlass:theme");var d=t==="dark"||(t!=="light"&&q.matches);document.documentElement.dataset.theme=d?"dark":"light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=d?"#000000":"#ffffff"}catch(e){}}f();q.addEventListener("change",f)})()`;
const WORKER = `if("serviceWorker"in navigator)addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${head.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body>
        <MotionProvider>
          <SessionProvider>{children}</SessionProvider>
        </MotionProvider>
        {process.env.NODE_ENV === "production" && <script dangerouslySetInnerHTML={{ __html: WORKER }} />}
      </body>
    </html>
  );
}
