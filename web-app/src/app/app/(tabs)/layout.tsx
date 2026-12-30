"use client";
import { conserveData } from "@/lib/connection";
import { ToolsButton } from "@/components/tools";

import { motion } from "framer-motion";
import { Group, Library, MessageCircle, Practice, Route } from "@/components/icons";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Mark, Wordmark } from "@/components/ui";
import { MyFace } from "@/components/avatar";
import { InstallCard } from "@/components/install-app";
import { getSavedTabPath, tabRootForPath, type TabRoot } from "@/lib/background-jobs";

const TABS: { href: TabRoot; label: string; icon: typeof Route }[] = [
  { href: "/app", label: "Today", icon: Route },
  { href: "/app/tutor", label: "Tutor", icon: MessageCircle },
  { href: "/app/library", label: "Library", icon: Library },
  { href: "/app/practice", label: "Practice", icon: Practice },
  { href: "/app/together", label: "Together", icon: Group },
];

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const activeTab = tabRootForPath(pathname);
  const isOn = (href: TabRoot) => activeTab === href;
  const youOn = pathname.startsWith("/app/you");

  function predict(href: TabRoot) {
    if (!isOn(href) && !conserveData()) router.prefetch(getSavedTabPath(href));
  }

  function openTab(e: React.MouseEvent<HTMLAnchorElement>, href: TabRoot) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    // Tapping an inactive tab restores the last sub-page you were on in that section (e.g. Custom Quiz, WASSCE Simulator, or a book).
    // Tapping the already-active tab while on a sub-page cleanly returns to its root menu.
    if (!isOn(href)) {
      const saved = getSavedTabPath(href);
      if (saved !== href) {
        e.preventDefault();
        router.push(saved);
      }
    }
  }

  const avatar = (
    <Link
      href="/app/you"
      aria-label="You and your settings"
      aria-current={youOn ? "page" : undefined}
      className={`press grid size-11 place-items-center rounded-full ${youOn ? "ring-2 ring-ink" : ""}`}
    >
      <MyFace className="size-10" />
    </Link>
  );

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-transparent bg-bg md:border-line">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 md:px-8">
          <Link href="/app" aria-label="EduClass, today">
            <span className="hidden lg:block">
              <Wordmark />
            </span>
            <Mark className="size-7 lg:hidden" />
          </Link>
          <nav aria-label="Main" className="hidden gap-1 md:flex">
            {TABS.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                prefetch={false}
                onPointerEnter={() => predict(t.href)}
                onFocus={() => predict(t.href)}
                onClick={(e) => openTab(e, t.href)}
                aria-current={isOn(t.href) ? "page" : undefined}
                className={`relative px-3 py-2.5 lg:px-4 text-[16px] font-medium ${isOn(t.href) ? "text-bg" : "text-ink-2 hover:text-ink"}`}
              >
                {isOn(t.href) && (
                  <motion.span
                    layoutId="tab"
                    className="absolute inset-0 rounded-full bg-ink"
                    transition={{ type: "spring", stiffness: 480, damping: 40 }}
                  />
                )}
                <span className="relative flex items-center gap-2">
                  <t.icon className={`hidden size-5 lg:block ${isOn(t.href) ? "" : "duo-off"}`} />
                  {t.label}
                </span>
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2"><ToolsButton />{avatar}</div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pt-4 pb-32 md:px-8 md:pt-12 md:pb-24">{children}</main>
      <InstallCard lift />

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-5">
          {TABS.map(({ href, label, icon: Icon }) => {
            const on = isOn(href);
            return (
              <Link
                key={href}
                href={href}
                prefetch={false}
                onPointerEnter={() => predict(href)}
                onFocus={() => predict(href)}
                onClick={(e) => openTab(e, href)}
                aria-current={on ? "page" : undefined}
                className={`press flex h-16 flex-col items-center justify-center gap-1 text-[13px] font-medium ${on ? "text-ink" : "text-ink-3"}`}
              >
                <Icon className={`size-6.5 ${on ? "" : "duo-off"}`} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
