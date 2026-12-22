"use client";
import { useEffect, useRef, useState } from "react";
import type { Card } from "@/lib/scan";
import { BookCard } from "./book-card";

/** Inside a form: watches its two title boxes and shows books you may already have. */
export function SimilarBooks() {
  const here = useRef<HTMLDivElement>(null);
  const [books, setBooks] = useState<Card[]>([]);
  useEffect(() => {
    const form = here.current?.closest("form");
    if (!form) return;
    let timer: ReturnType<typeof setTimeout>, latest = 0;
    const check = async () => {
      const mine = ++latest;
      const data = new FormData(form);
      const names = [...new Set(["title", "titleEnglish"].map((n) => String(data.get(n) ?? "").trim()))].filter((t) => t.length > 3);
      const lists = await Promise.all(names.map((t) =>
        fetch(`/scan/similar?title=${encodeURIComponent(t)}`).then((r) => (r.ok ? (r.json() as Promise<Card[]>) : []), () => [])));
      if (mine === latest) setBooks([...new Map(lists.flat().map((b) => [b.id, b])).values()].slice(0, 3));
    };
    const typed = (event: Event) => {
      if (!(event.target instanceof HTMLInputElement) || !event.target.name.startsWith("title")) return;
      clearTimeout(timer);
      timer = setTimeout(check, 400);
    };
    form.addEventListener("input", typed);
    timer = setTimeout(check, 0); // titles may already be filled in from a barcode
    return () => { latest = -1; clearTimeout(timer); form.removeEventListener("input", typed); };
  }, []);
  return (
    <div ref={here} role="status" className={books.length ? "rounded-card bg-warn-bg p-3 sm:col-span-2" : "sr-only"}>
      {books.length > 0 && <>
        <p className="mb-2 px-2 pt-1 font-medium text-warn">You may already have this book:</p>
        <div className="grid gap-2 sm:grid-cols-2">{books.map((b) => <BookCard key={b.id} book={b} newTab />)}</div>
      </>}
    </div>
  );
}
