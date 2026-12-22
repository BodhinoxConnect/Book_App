"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Icon } from "./icon";

// The pages opened since the app started, so "back" can return to the same search and scroll position.
const trail: string[] = [];
let stepped = false;
if (typeof window !== "undefined") window.addEventListener("popstate", () => { stepped = true; });
const LISTS = ["/", "/loans", "/review"];

/** Placed once in the layout: remembers the way here. */
export function Trail() {
  const path = usePathname();
  useEffect(() => {
    if (stepped && trail.at(-2) === path) trail.pop();
    else if (trail.at(-1) !== path) trail.push(path);
    stepped = false;
  }, [path]);
  return null;
}

/** Waits until the page being returned to is on screen. */
const arrived = (path: string) => new Promise<void>((done) => {
  const start = performance.now();
  const look = () => {
    if ((location.pathname === path && document.querySelector(`[data-page="${path}"]`)) || performance.now() - start > 900) done();
    else setTimeout(look, 16);
  };
  look();
});

export function BackLink({ href, cover }: { href: string; cover?: number }) {
  const router = useRouter();
  return (
    <Link href={href} transitionTypes={["nav-back"]} className="round" aria-label="Back"
      onClick={(event) => {
        const before = trail.at(-2);
        if (event.ctrlKey || event.metaKey || event.shiftKey || !before || !(before === href || LISTS.includes(before))) return;
        event.preventDefault();
        if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return router.back();
        // React leaves history steps without animation, so the cover's flight back is done here.
        const mark = () => {
          const el = document.querySelector<HTMLElement>(`[data-cover="${cover}"]`);
          const at = el?.getBoundingClientRect();
          if (el && at && at.bottom > 0 && at.top < innerHeight) el.style.setProperty("view-transition-name", "returning-cover");
          return el;
        };
        mark();
        let landed: HTMLElement | null = null;
        const flight = document.startViewTransition(async () => { router.back(); await arrived(before); landed = mark(); });
        void flight.finished.finally(() => landed?.style.removeProperty("view-transition-name"));
      }}>
      <Icon name="back" />
    </Link>
  );
}
