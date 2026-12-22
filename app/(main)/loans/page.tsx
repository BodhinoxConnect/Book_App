import Link from "next/link";
import { returnLoan } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { AppBar } from "@/components/app-bar";
import { Cover } from "@/components/cover";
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
    <div className="mx-auto max-w-2xl">
      <AppBar title="Lent out" note={loans.length ? `${loans.length} with friends` : undefined} />
      {loans.length === 0 ? <p className="card text-center">No books are lent out. To lend one, open the book and enter who is taking it.</p> : (
        <ul className="card divide-y divide-line py-1">
          {loans.map((l) => (
            <li key={l.id} className="grid grid-cols-[56px_1fr] items-center gap-4 py-4">
              <Cover id={l.book.id} version={l.book.cover?.updatedAt} title="" />
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/books/${l.book.id}`} className="font-semibold">{l.book.title}</Link>
                  {l.book.titleEnglish !== l.book.title && <p className="text-sm text-soft">{l.book.titleEnglish}</p>}
                  <p className="text-sm">{l.borrower}, since {showDay(l.lentOn)}{l.dueOn && <span className={isOverdue(l) ? "font-semibold text-warn" : ""}>, {isOverdue(l) ? "overdue since" : "due"} {showDay(l.dueOn)}</span>}</p>
                </div>
                <ActionForm look="btn-quiet" action={returnLoan.bind(null, l.id)} submit="Returned" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
