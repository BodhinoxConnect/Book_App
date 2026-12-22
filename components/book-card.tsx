import Link from "next/link";
import type { Card } from "@/lib/scan";

export function BookCard({ book: b, newTab }: { book: Card; newTab?: boolean }) {
  return (
    <Link href={`/books/${b.id}`} transitionTypes={["nav-forward"]} target={newTab ? "_blank" : undefined} className="flex gap-4 press rounded-card bg-card p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {b.cover && <img src={b.cover} alt="" className="h-28 w-19 shrink-0 rounded-xl object-cover" />}
      <span className="min-w-0">
        <span className="block font-semibold leading-snug">{b.title}{b.volume ? ` (${b.volume})` : ""}</span>
        {b.titleEnglish && b.titleEnglish !== b.title && <span className="block text-sm text-soft">{b.titleEnglish}</span>}
        {b.author && <span className="block text-sm text-soft">{b.author}</span>}
        <span className={`mt-1 block text-sm font-medium ${b.lent ? "text-warn" : "text-accent"}`}>
          {b.lent ? (b.copies > 1 ? `${b.lent} of ${b.copies} lent out` : "Lent out") : b.copies > 1 ? `${b.copies} copies` : "In your collection"}
        </span>
      </span>
    </Link>
  );
}
