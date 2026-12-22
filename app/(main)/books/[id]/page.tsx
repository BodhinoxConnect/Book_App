import Link from "next/link";
import { lend, removeBook, returnLoan } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { AppBar } from "@/components/app-bar";
import { Cover } from "@/components/cover";
import { Flying, Slide } from "@/components/motion";
import { Reading } from "@/components/reading";
import { LANGUAGES } from "@/lib/labels";
import { isOverdue, showDay, today } from "@/lib/dates";
import { db } from "@/lib/db";
import { findBook } from "@/lib/find-book";

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const b = await findBook(params);
  const friends = await db.loan.findMany({ distinct: ["borrower"], select: { borrower: true }, orderBy: { borrower: "asc" } });
  const out = b.loans.filter((l) => !l.returnedOn).length;
  const facts: [string, string][] = [
    ["Language", LANGUAGES[b.language] ?? b.language], ["Category", b.category], ["Publisher", b.publisher],
    ["Volume or part", b.volume], ["ISBN", b.isbn], ["Copies", out ? `${b.copies}, ${out} lent out` : String(b.copies)],
  ];
  return (
    <Slide><div className="mx-auto max-w-4xl" data-page={`/books/${b.id}`}>
      {b.cover && (
        // The cover's own colours, softly behind the page.
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-120 overflow-hidden mask-b-from-20%">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/covers/${b.id}?v=${b.cover.updatedAt.getTime()}`} alt="" className="size-full scale-125 object-cover opacity-45 blur-3xl" />
        </div>
      )}
      <AppBar back="/" cover={b.id}><Link href={`/books/${b.id}/edit`} transitionTypes={["nav-forward"]} className="btn-quiet mr-2">Edit details</Link></AppBar>
      <div className="grid gap-6 md:grid-cols-[280px_1fr] md:gap-10">
        <section className="pt-3 text-center md:sticky md:top-20 md:self-start">
          <div className="mx-auto w-48 md:w-60"><Flying id={b.id}><div data-cover={b.id}><Cover id={b.id} version={b.cover?.updatedAt} title={b.title} whole /></div></Flying></div>
          <h1 className="mt-6 text-[1.75rem] font-bold leading-tight wrap-break-word">{b.title}</h1>
          {b.titleEnglish && b.titleEnglish !== b.title && <p className="mt-1 text-lg text-soft">{b.titleEnglish}</p>}
          {(b.author || b.authorEnglish) && <p className="mt-2 font-medium">{[...new Set([b.author, b.authorEnglish])].filter(Boolean).join(" / ")}</p>}
        </section>
        <div className="min-w-0 space-y-6">
          {b.needsReview && <p className="rounded-card bg-warn-bg p-5 text-warn">Needs checking{b.reviewNote ? `: ${b.reviewNote}` : "."}</p>}
          <section>
            <h2 className="group-title">Details</h2>
            <dl className="card divide-y divide-line py-1">
              {facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-6 py-3.5"><dt>{k}</dt><dd className="text-right text-accent">{v}</dd></div>)}
            </dl>
          </section>
          <section>
            <h2 className="group-title">Reading</h2>
            <Reading key={b.id} id={b.id} start={{ status: b.status, rating: b.rating ?? 0, notes: b.notes }} />
          </section>
          <section>
            <h2 className="group-title">Lending</h2>
            <div className="card">
              {out < b.copies ? (
                <ActionForm key={b.loans.length} action={lend.bind(null, b.id)} submit="Lend this book" done="Lent out">
                  <datalist id="friends">{friends.map((f) => <option key={f.borrower} value={f.borrower} />)}</datalist>
                  <div className="mb-4 grid grid-cols-2 gap-4">
                    <label className="col-span-2"><span className="label">Lent to</span><input className="field" name="borrower" list="friends" autoComplete="off" required maxLength={200} /></label>
                    <label className="min-w-0"><span className="label">Lent on</span><input className="field" type="date" name="lentOn" defaultValue={today()} required /></label>
                    <label className="min-w-0"><span className="label">Due (optional)</span><input className="field" type="date" name="dueOn" /></label>
                  </div>
                </ActionForm>
              ) : <p className="text-soft">{b.copies === 1 ? "Your copy is lent out." : "All copies are lent out."}</p>}
              {b.loans.length > 0 && (
                <ul className="mt-4 divide-y divide-line border-t border-line">
                  {b.loans.map((l) => (
                    <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0">
                      <span><strong>{l.borrower}</strong>, from {showDay(l.lentOn)}
                        {l.returnedOn ? `, returned ${showDay(l.returnedOn)}` : l.dueOn ? <span className={isOverdue(l) ? "font-semibold text-warn" : ""}>, {isOverdue(l) ? "overdue since" : "due"} {showDay(l.dueOn)}</span> : ""}</span>
                      {!l.returnedOn && <ActionForm look="btn-quiet" action={returnLoan.bind(null, l.id)} submit="Returned" done="Marked as returned" />}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          <ActionForm look="btn-danger w-full bg-card" action={removeBook.bind(null, b.id)} submit="Delete book"
            confirm={`Delete "${b.title}" with its cover, notes and lending history? This can't be undone.`} />
        </div>
      </div>
    </div></Slide>
  );
}
