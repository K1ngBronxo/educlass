import { useSyncExternalStore } from "react";

/** Chrome's own "install this app" question, which it lets us ask once when the person taps. */
export interface InstallQuestion extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
declare global {
  interface Window {
    /** Kept by a script in the page head, because Chrome can offer before the app has loaded. */
    __install?: InstallQuestion;
  }
}

export type Phone = "safari" | "ios-browser" | "ios-inside" | "android" | "samsung" | "android-inside";

/** Which steps fit this phone. "inside" means a page opened within WhatsApp, Instagram and the like, which cannot add apps. Null on computers. */
export function phoneOf(ua: string, touchPoints = 0): Phone | null {
  const inside = /FBAN|FBAV|Instagram|WhatsApp|Snapchat|musical_ly|BytedanceWebview|TikTok|Line\/|Twitter|LinkedInApp|GSA\//i.test(ua);
  // An iPad says it is a Mac, but no Mac has a touch screen.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) {
    if (inside || !/Safari\//.test(ua)) return "ios-inside";
    return /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|Brave/.test(ua) ? "ios-browser" : "safari";
  }
  if (/Android/.test(ua)) {
    if (inside || /; wv\)/.test(ua)) return "android-inside";
    return /SamsungBrowser/.test(ua) ? "samsung" : "android";
  }
  return null;
}

const KEY = "educlass:install";
const WEEK = 7 * 86_400_000;
const SIGNAL = "educlass:install";

export interface InstallState {
  phone: Phone | null;
  /** One tap will open the phone's own install question. */
  oneTap: boolean;
  installed: boolean;
  /** Not already added, and not asked to wait. */
  offer: boolean;
}
const NOTHING: InstallState = { phone: null, oneTap: false, installed: false, offer: false };
let last = NOTHING;

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
function write(value: string) {
  try {
    localStorage.setItem(KEY, value);
  } catch {}
  dispatchEvent(new Event(SIGNAL));
}
const openedAsApp = () =>
  matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

function look(): InstallState {
  const saved = read();
  const oneTap = !!window.__install;
  // Chrome only offers when the app is not there, so an offer means it was removed since.
  const installed = openedAsApp() || (saved === "installed" && !oneTap);
  const phone = phoneOf(navigator.userAgent, navigator.maxTouchPoints);
  const offer = !!phone && !installed && !(Number(saved) > Date.now());
  if (last.phone !== phone || last.oneTap !== oneTap || last.installed !== installed || last.offer !== offer)
    last = { phone, oneTap, installed, offer };
  return last;
}

function subscribe(changed: () => void) {
  const done = () => {
    window.__install = undefined;
    write("installed");
  };
  addEventListener(SIGNAL, changed);
  addEventListener("appinstalled", done);
  return () => {
    removeEventListener(SIGNAL, changed);
    removeEventListener("appinstalled", done);
  };
}

export const useInstall = () => useSyncExternalStore(subscribe, look, () => NOTHING);

/** Leaves the person alone for a week. */
export const notNow = () => {
  if (read() !== "installed") write(String(Date.now() + WEEK));
};

/** Opens the phone's own question. False when there is none to open. */
export async function askToInstall(): Promise<boolean> {
  const question = window.__install;
  if (!question) return false;
  window.__install = undefined; // it can only be used once
  try {
    await question.prompt();
    if ((await question.userChoice).outcome === "accepted") write("installed");
    else notNow();
    return true;
  } catch {
    dispatchEvent(new Event(SIGNAL));
    return false;
  }
}
