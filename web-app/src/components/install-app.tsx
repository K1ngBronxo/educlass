"use client";
import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { backgroundJobs } from "@/lib/background-jobs";
import { askToInstall, notNow, type Phone, useInstall } from "@/lib/install";
import { useSession } from "@/lib/session";
import { AddSquare, Check, Copy, Dots, Menu, Out, Share, X } from "./icons";
import { Button, IconButton, LinkButton, Sheet } from "./ui";

type Step = { icon: typeof Share; text: React.ReactNode; more?: string };
const HOME = <b>Add to Home Screen</b>;
const STEPS: Partial<Record<Phone, Step[]>> = {
  safari: [
    { icon: Share, text: <>Tap <b>Share</b></>, more: "If you cannot see it, tap the three dots beside the address first." },
    { icon: AddSquare, text: <>Scroll down and tap {HOME}</>, more: "Not there? Tap View More or Edit Actions at the end of the list." },
    { icon: Check, text: <>Tap <b>Add</b> at the top</>, more: "If you see Open as Web App, leave it on." },
  ],
  "ios-browser": [
    { icon: Share, text: <>Tap <b>Share</b> beside the address</>, more: "In some browsers it is inside the menu." },
    { icon: AddSquare, text: <>Scroll down and tap {HOME}</> },
    { icon: Check, text: <>Tap <b>Add</b> at the top</> },
  ],
  android: [
    { icon: Dots, text: <>Tap the <b>three dots</b> to open the browser menu</> },
    { icon: AddSquare, text: <>Tap <b>Add to Home screen</b> or <b>Install app</b></> },
    { icon: Check, text: <>Tap <b>Install</b> or <b>Add</b></> },
  ],
  samsung: [
    { icon: Menu, text: <>Tap the <b>three lines</b> to open the browser menu</> },
    { icon: AddSquare, text: <>Tap <b>Add to</b> or <b>Add page to</b>, then <b>Home screen</b></> },
    { icon: Check, text: <>Tap <b>Add</b></> },
  ],
};

// eslint-disable-next-line @next/next/no-img-element -- the same small file the phone uses
const AppIcon = ({ className }: { className: string }) => <img src="/images/icon-192.png" alt="" className={`shrink-0 border border-line ${className}`} />;

function CopyLink() {
  const [state, set] = useState<"" | "copied" | "failed">("");
  const link = `${location.origin}/app`;
  return (
    <>
      <Button
        size="lg"
        look="soft"
        className="w-full"
        onClick={() =>
          navigator.clipboard.writeText(link).then(
            () => set("copied"),
            () => set("failed"),
          )
        }
      >
        {state === "copied" ? <Check className="size-5" /> : <Copy className="size-5" />}
        {state === "copied" ? "Link copied" : "Copy the link"}
      </Button>
      {state === "failed" && <p className="text-center break-all select-all">{link}</p>}
    </>
  );
}

function InstallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { phone, oneTap, installed } = useInstall();
  const { session } = useSession();
  const inside = phone === "ios-inside" || phone === "android-inside";
  const steps = phone && STEPS[phone];
  // An iPhone gives the new app its own empty storage, so work that is only on this device would seem lost.
  const guestOnApple = session?.provider === "guest" && (phone === "safari" || phone === "ios-browser");
  return (
    <Sheet open={open} onClose={onClose} title={installed ? "It is on your phone" : inside ? "Open it in your browser first" : "Add EduClass to your phone"}>
      {installed ? (
        <div className="grid gap-5">
          <p className="text-[17px] text-ink-2">Look for this picture on your home screen or with your other apps.</p>
          <AppIcon className="mx-auto size-20 rounded-[22px]" />
          <Button size="lg" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : inside ? (
        <div className="grid gap-3">
          <p className="mb-2 text-[17px] text-ink-2">
            You opened EduClass inside another app, and that app cannot add it to your home screen.{" "}
            {phone === "ios-inside" ? "Copy the link, then paste it in Safari." : "Open it in Chrome and try again there."}
          </p>
          {phone === "android-inside" && (
            <a
              href={`intent://${location.host}/app#Intent;scheme=https;package=com.android.chrome;end`}
              className="press inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-ink px-7 text-[17px] font-semibold text-bg"
            >
              Open in Chrome <Out className="size-5" />
            </a>
          )}
          <CopyLink />
        </div>
      ) : (
        <>
          {guestOnApple && (
            <div className="mb-6 rounded-3xl bg-wash p-5">
              <p className="font-medium">Make an account first</p>
              <p className="mt-1 mb-4 text-[15px] text-ink-2">
                You are using EduClass without an account. Your notes stay in this browser and will not show in the app on your home screen.
              </p>
              <LinkButton href="/app/you" onClick={onClose}>Go to my account</LinkButton>
            </div>
          )}
          {oneTap ? (
            <Button size="lg" className="w-full" onClick={() => void askToInstall()}>
              Install EduClass
            </Button>
          ) : (
            <ol className="grid gap-5">
              {steps?.map((s, i) => (
                <li key={i} className="flex gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-wash">
                    <s.icon className="size-6" />
                  </span>
                  <span className="self-center text-[17px]">
                    <span className="sr-only">Step {i + 1}. </span>
                    {s.text}
                    {s.more && <span className="mt-0.5 block text-[15px] text-ink-2">{s.more}</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </Sheet>
  );
}

/** Opens the phone's own question when there is one, and shows the steps when there is not. */
function useAdd() {
  const [open, setOpen] = useState(false);
  return {
    add: async () => {
      if (!(await askToInstall())) setOpen(true);
    },
    open,
    close: () => {
      setOpen(false);
      notNow();
    },
  };
}

const ASK_ON = ["/", "/app", "/app/library", "/app/practice", "/app/together"];
const NO_JOBS: never[] = [];

/** The card that slides up on a phone soon after opening EduClass. */
export function InstallCard({ lift = false }: { lift?: boolean }) {
  const { offer, oneTap, phone } = useInstall();
  const { add, open, close } = useAdd();
  const pathname = usePathname();
  const busy = useSyncExternalStore(backgroundJobs.subscribe, () => backgroundJobs.all(), () => NO_JOBS).some((j) => !j.dismissed);
  const [settled, settle] = useState(false);
  // Android often needs a few seconds before it lets us offer the one-tap way.
  const wait = !oneTap && (phone === "android" || phone === "samsung") ? 7000 : 1500;
  useEffect(() => {
    if (!offer || settled) return;
    const t = setTimeout(() => settle(true), wait);
    return () => clearTimeout(t);
  }, [offer, settled, wait]);
  const show = settled && offer && !busy && !open && ASK_ON.includes(pathname);
  return (
    <>
      <AnimatePresence>
        {show && (
          <motion.aside
            aria-label="Add EduClass to your phone"
            initial={{ y: 140, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 140, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className={`fixed inset-x-3 z-30 mx-auto flex max-w-md items-center gap-3 rounded-[28px] border border-line bg-bg p-3 shadow-lift ${
              lift ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-5" : "bottom-[calc(0.75rem+env(safe-area-inset-bottom))]"
            }`}
          >
            <AppIcon className="size-13 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <p className="leading-tight font-semibold">EduClass app</p>
              <p className="mt-0.5 text-[14px] leading-snug text-ink-2">Add it to your home screen</p>
            </div>
            <Button onClick={() => void add()}>{oneTap ? "Install" : "Add"}</Button>
            <IconButton label="Not now" onClick={notNow} className="-ml-2">
              <X className="size-5" />
            </IconButton>
          </motion.aside>
        )}
      </AnimatePresence>
      <InstallSheet open={open} onClose={close} />
    </>
  );
}

/** Always on the You page, for anyone who said not now. */
export function InstallSection() {
  const { phone, oneTap, installed } = useInstall();
  const { add, open, close } = useAdd();
  if ((!phone && !oneTap) || (installed && !open)) return null;
  return (
    <section>
      <h2 className="text-[26px]">EduClass on your {phone ? "phone" : "computer"}</h2>
      <p className="mt-1 mb-5 max-w-[56ch] text-ink-2">Add it to your {phone ? "home screen" : "apps"} and open it in one tap.</p>
      <Button look="soft" onClick={() => void add()}>
        <AddSquare className="size-5" /> {oneTap ? "Install EduClass" : "Add to home screen"}
      </Button>
      <InstallSheet open={open} onClose={close} />
    </section>
  );
}
