import type { Metadata, Viewport } from "next";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/instrument-sans";
import { MotionProvider } from "@/components/motion";
import { PaletteKeeper } from "@/components/themes";
import { SessionProvider } from "@/lib/session";
import "./globals.css";


export const metadata: Metadata = {
  title: { default: "EduClass, a study tutor for SHS students", template: "%s | EduClass" },
  description:
    "Bring your notes and your exam date. EduClass builds your path to the WASSCE and teaches you one topic at a time.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/images/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "EduClass" },
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

// Runs before first paint so a dark mode student never sees a white flash, and again if the device changes mode.
const THEME = `(function(){var q=matchMedia("(prefers-color-scheme: dark)");function f(){try{document.documentElement.dataset.palette=location.pathname.indexOf("/app")===0&&localStorage.getItem("educlass:colours")||"classic";var t=localStorage.getItem("educlass:theme");var d=t==="dark"||(t!=="light"&&q.matches);document.documentElement.dataset.theme=d?"dark":"light";var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=d?"#000000":"#ffffff"}catch(e){}}f();q.addEventListener("change",f)})()`;
// Chrome can offer to install before the app has loaded. Keep the offer for lib/install.
const CATCH_INSTALL = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__install=e;dispatchEvent(new Event("educlass:install"))})`;
const WORKER = `if("serviceWorker"in navigator)addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME + ";" + CATCH_INSTALL }} />
      </head>
      <body>
        <MotionProvider>
          <PaletteKeeper />
          <SessionProvider>{children}</SessionProvider>
        </MotionProvider>
        {process.env.NODE_ENV === "production" && <script dangerouslySetInnerHTML={{ __html: WORKER }} />}
      </body>
    </html>
  );
}
