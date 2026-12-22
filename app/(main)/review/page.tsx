import Link from "next/link";
import { markChecked } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { AppBar } from "@/components/app-bar";
import { Slide } from "@/components/motion";
import { Icon } from "@/components/icon";
import { Cover } from "@/components/cover";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata = { title: "To check" };

export default async function ReviewPage() {
  await requireUser();
  const books = await db.book.findMany({ where: { needsReview: true }, orderBy: { id: "asc" }, omit: { notes: true, searchText: true }, include: { cover: { select: { updatedAt: true } } } });
  return (
    <Slide><div className="mx-auto max-w-2xl" data-page="/review">
      <AppBar title="To check" note={books.length ? "Compare each entry with the real book" : undefined} />
      {books.length === 0 && (
        <div className="card flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-chosen text-accent"><Icon name="check" size={30} /></span>
          <h2 className="text-lg font-bold">Everything is checked</h2>
        </div>
      )}
      <ul className="space-y-4">
        {books.map((b) => (
          <li key={b.id} className="card">
            <div className="grid grid-cols-[88px_1fr] gap-4">
              <Cover id={b.id} version={b.cover?.updatedAt} title={b.cover ? b.title : ""} />
              <div className="min-w-0">
                <h2 className="text-lg font-semibold leading-snug">{b.title}{b.volume ? ` (${b.volume})` : ""}</h2>
                <p className="text-sm text-soft">{b.titleEnglish}</p>
                <p className="mt-1 text-sm">{b.author || "Author not known"}</p>
              </div>
            </div>
            <p className="my-4 rounded-2xl bg-warn-bg px-4 py-3 text-sm text-warn">{b.reviewNote || "Please check this entry."}</p>
            <div className="grid grid-cols-2 gap-3">
              <Link href={`/books/${b.id}/edit`} transitionTypes={["nav-forward"]} className="btn-quiet">Correct it</Link>
              <ActionForm look="btn w-full" action={markChecked.bind(null, b.id)} submit="It's right" done="Checked" />
            </div>
          </li>
        ))}
      </ul>
    </div></Slide>
  );
}
