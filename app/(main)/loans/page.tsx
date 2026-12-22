import Link from "next/link";
import { returnLoan } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { requireUser } from "@/lib/auth";
import { isOverdue, showDay } from "@/lib/dates";
import { db } from "@/lib/db";

export const metadata = { title: "Lent out" };

export default async function LoansPage() {
  await requireUser();
  // The earliest due date comes first, so overdue books lead the list.
  const loans = await db.loan.findMany({
    where: { returnedOn: null }, orderBy: [{ dueOn: { sort: "asc", nulls: "last" } }, { lentOn: "asc" }],
    include: { book: { select: { id: true, title: true, titleEnglish: true } } },
  });
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">Lent out</h1>
      {loans.length === 0 ? <p>No books are lent out. To lend one, open the book and enter who is taking it.</p> : (
        <ul className="divide-y divide-line border-y border-line">
          {loans.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0">
                <Link href={`/books/${l.book.id}`} className="font-semibold underline">{l.book.title}</Link>
                {l.book.titleEnglish !== l.book.title && <span className="text-soft"> {l.book.titleEnglish}</span>}
                <p>{l.borrower}, since {showDay(l.lentOn)}{l.dueOn && <span className={isOverdue(l) ? "font-semibold text-warn" : ""}>, {isOverdue(l) ? "overdue since" : "due"} {showDay(l.dueOn)}</span>}</p>
              </div>
              <ActionForm quiet action={returnLoan.bind(null, l.id)} submit="Returned" />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
