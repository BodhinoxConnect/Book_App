"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

/** Updates the results while you type or choose a filter. Without JavaScript it is a normal form. */
export function SearchForm({ current, children }: { current: Record<string, string | undefined>; children: React.ReactNode }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, start] = useTransition();
  const state = JSON.stringify(current);

  // After "Clear" or the back button, show what the address says, but never touch the box being typed in.
  useEffect(() => {
    const values = JSON.parse(state) as Record<string, string | undefined>;
    for (const field of form.current?.elements ?? [])
      if ((field instanceof HTMLInputElement || field instanceof HTMLSelectElement) && field.name && field !== document.activeElement)
        field.value = values[field.name] ?? "";
  }, [state]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = () => {
    clearTimeout(timer.current);
    if (!form.current) return;
    const query = new URLSearchParams();
    for (const [name, value] of new FormData(form.current)) if (String(value).trim()) query.set(name, String(value).trim());
    start(() => router.replace(query.size ? `/?${query}` : "/", { scroll: false }));
  };
  return (
    <form ref={form} role="search" className="mb-6" aria-busy={pending}
      onSubmit={(event) => { event.preventDefault(); go(); }}
      onInput={(event) => {
        clearTimeout(timer.current);
        timer.current = setTimeout(go, event.target instanceof HTMLSelectElement ? 0 : 300);
      }}>
      {children}
    </form>
  );
}
