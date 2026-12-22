import Link from "next/link";
import { lend, removeBook, returnLoan, saveReading } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Cover } from "@/components/cover";
import { LANGUAGES, STATUSES } from "@/lib/labels";
import { isOverdue, showDay, today } from "@/lib/dates";
import { findBook } from "@/lib/find-book";

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const b = await findBook(params);
  const out = b.loans.filter((l) => !l.returnedOn).length;
  const facts: [string, string][] = [
    ["Language", LANGUAGES[b.language] ?? b.language], ["Category", b.category], ["Publisher", b.publisher],
    ["Volume or part", b.volume], ["ISBN", b.isbn], ["Copies", out ? `${b.copies}, ${out} lent out` : String(b.copies)],
  ];
  return (
    <div className="grid gap-8 md:grid-cols-[260px_1fr]">
      <div className="mx-auto w-52 md:w-full"><Cover id={b.id} version={b.cover?.updatedAt} title={b.title} /></div>
      <div className="min-w-0 space-y-8">
        <section>
          <h1 className="text-3xl font-bold leading-tight wrap-break-word">{b.title}</h1>
          {b.titleEnglish && b.titleEnglish !== b.title && <p className="mt-1 text-lg text-soft">{b.titleEnglish}</p>}
          {(b.author || b.authorEnglish) && <p className="mt-2">{[...new Set([b.author, b.authorEnglish])].filter(Boolean).join(" / ")}</p>}
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1">
            {facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd>{v}</dd></div>)}
          </dl>
          {b.needsReview && <p className="mt-4 rounded-md bg-warn-bg p-3 text-warn">Needs checking{b.reviewNote ? `: ${b.reviewNote}` : "."}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={`/books/${b.id}/edit`} className="btn-quiet">Edit details</Link>
            <ActionForm quiet action={removeBook.bind(null, b.id)} submit="Delete book"
              confirm={`Delete "${b.title}" with its cover, notes and lending history? This can't be undone.`} />
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-xl font-bold">Reading</h2>
          <ActionForm action={saveReading.bind(null, b.id)} submit="Save reading">
            <div className="grid gap-4 sm:grid-cols-2">
              <label><span className="label">Status</span>
                <select className="field" name="status" defaultValue={b.status}>
                  {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select></label>
              <label><span className="label">Rating</span>
                <select className="field" name="rating" defaultValue={b.rating ?? ""}>
                  <option value="">Not rated</option>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} of 5</option>)}
                </select></label>
              <label className="mb-4 sm:col-span-2"><span className="label">Notes</span>
                <textarea className="field min-h-32" name="notes" defaultValue={b.notes} maxLength={20000} /></label>
            </div>
          </ActionForm>
        </section>
        <section>
          <h2 className="mb-3 text-xl font-bold">Lending</h2>
          {out < b.copies ? (
            <ActionForm key={b.loans.length} action={lend.bind(null, b.id)} submit="Lend this book">
              <div className="mb-4 grid gap-4 sm:grid-cols-3">
                <label><span className="label">Lent to</span><input className="field" name="borrower" required maxLength={200} /></label>
                <label><span className="label">Lent on</span><input className="field" type="date" name="lentOn" defaultValue={today()} required /></label>
                <label><span className="label">Due back (optional)</span><input className="field" type="date" name="dueOn" /></label>
              </div>
            </ActionForm>
          ) : <p className="text-soft">{b.copies === 1 ? "Your copy is lent out." : "All copies are lent out."}</p>}
          {b.loans.length > 0 && (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {b.loans.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span><strong>{l.borrower}</strong>, from {showDay(l.lentOn)}
                    {l.returnedOn ? `, returned ${showDay(l.returnedOn)}` : l.dueOn ? <span className={isOverdue(l) ? "font-semibold text-warn" : ""}>, {isOverdue(l) ? "overdue since" : "due"} {showDay(l.dueOn)}</span> : ""}</span>
                  {!l.returnedOn && <ActionForm quiet action={returnLoan.bind(null, l.id)} submit="Returned" />}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
