import Link from "next/link";
import { markChecked } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Cover } from "@/components/cover";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "To check" };

export default async function ReviewPage() {
  await requireUser();
  const books = await db.book.findMany({ where: { needsReview: true }, orderBy: { id: "asc" }, omit: { notes: true, searchText: true }, include: { cover: { select: { updatedAt: true } } } });
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">To check</h1>
      {books.length === 0 ? <p>Nothing to check.</p> : <p className="mb-5 text-soft">Compare each entry with the real book. Correct it, or confirm that it is right.</p>}
      <ul className="divide-y divide-line">
        {books.map((b) => (
          <li key={b.id} className="grid grid-cols-[96px_1fr] gap-4 py-5 sm:grid-cols-[130px_1fr]">
            <Cover id={b.id} version={b.cover?.updatedAt} title={b.title} />
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">{b.title}{b.volume ? ` (${b.volume})` : ""}</h2>
              <p className="text-soft">{b.titleEnglish}</p>
              <p>{b.author || "Author not known"}</p>
              <p className="my-3 rounded-md bg-warn-bg p-3 text-warn">{b.reviewNote || "Please check this entry."}</p>
              <div className="flex flex-wrap items-start gap-3">
                <Link href={`/books/${b.id}/edit`} className="btn-quiet">Correct it</Link>
                <ActionForm action={markChecked.bind(null, b.id)} submit="It's right" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
