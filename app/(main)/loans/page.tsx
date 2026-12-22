import Link from "next/link";
import { returnLoan } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { AppBar } from "@/components/app-bar";
import { Slide } from "@/components/motion";
import { Cover } from "@/components/cover";
import { Icon } from "@/components/icon";
import { requireUser } from "@/lib/auth";
import { isOverdue, showDay } from "@/lib/dates";
import { db } from "@/lib/db";

export const metadata = { title: "Lent out" };

export default async function LoansPage() {
  await requireUser();
  // The earliest due date comes first, so overdue books lead the list.
  const loans = await db.loan.findMany({
    where: { returnedOn: null }, orderBy: [{ dueOn: { sort: "asc", nulls: "last" } }, { lentOn: "asc" }],
    include: { book: { select: { id: true, title: true, titleEnglish: true, cover: { select: { updatedAt: true } } } } },
  });
  return (
    <Slide><div className="mx-auto max-w-2xl" data-page="/loans">
      <AppBar title="Lent out" note={loans.length ? `${loans.length} with friends` : undefined} />
      {loans.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-10 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-chosen text-accent"><Icon name="lent" size={30} /></span>
          <h2 className="text-lg font-bold">No books are lent out</h2>
          <p className="text-soft">To lend one, open the book and enter who is taking it.</p>
          <Link href="/" className="btn mt-2">Choose a book</Link>
        </div>
      ) : (
        <ul className="card divide-y divide-line py-1">
          {loans.map((l) => (
            <li key={l.id} className="grid grid-cols-[56px_1fr] items-center gap-4 py-4">
              <Cover id={l.book.id} version={l.book.cover?.updatedAt} title="" />
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/books/${l.book.id}`} transitionTypes={["nav-forward"]} className="font-semibold">{l.book.title}</Link>
                  {l.book.titleEnglish !== l.book.title && <p className="text-sm text-soft">{l.book.titleEnglish}</p>}
                  <p className="text-sm">{l.borrower}, since {showDay(l.lentOn)}{l.dueOn && <span className={isOverdue(l) ? "font-semibold text-warn" : ""}>, {isOverdue(l) ? "overdue since" : "due"} {showDay(l.dueOn)}</span>}</p>
                </div>
                <ActionForm look="btn-quiet" action={returnLoan.bind(null, l.id)} submit="Returned" done="Marked as returned" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div></Slide>
  );
}
