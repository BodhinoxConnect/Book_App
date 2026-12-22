"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icon";

/** The floating bar on the main pages. Pages opened from them have a back arrow instead. */
export function TabBar({ lent, review }: { lent: number; review: number }) {
  const path = usePathname();
  const tabs = [
    { href: "/", text: "Library", icon: "library", count: 0 }, { href: "/scan", text: "Scan", icon: "camera", count: 0 },
    { href: "/loans", text: "Lent out", icon: "lent", count: lent }, { href: "/review", text: "To check", icon: "check", count: review },
  ] as const;
  if (path === "/scan" || !tabs.some((t) => t.href === path)) return null;
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+0.9rem)] z-30 mx-auto flex w-[calc(100%-2rem)] max-w-sm gap-1 rounded-full bg-bar p-1.5 shadow-lift backdrop-blur-xl">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === path ? "page" : undefined}
          className={`press relative flex min-h-13 flex-1 flex-col items-center justify-center rounded-full text-xs font-semibold ${t.href === path ? "bg-chosen text-ink" : "text-soft"}`}>
          <Icon name={t.icon} />
          {t.text}
          {t.count > 0 && <span className="absolute left-1/2 top-0.5 ml-1.5 min-w-5 rounded-full bg-[#d9480f] px-1 text-center text-[11px] leading-5 text-white">{t.count}<span className="sr-only"> books</span></span>}
        </Link>
      ))}
    </nav>
  );
}
