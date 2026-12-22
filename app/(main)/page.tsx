import Link from "next/link";
import { Cover } from "@/components/cover";
import { SearchForm } from "@/components/search-form";
import { requireUser } from "@/lib/auth";
import { listBooks } from "@/lib/books";
import { db } from "@/lib/db";
import { LANGUAGES, STATUSES } from "@/lib/labels";
import { similarBooks } from "@/lib/similar";

function Pick({ name, label, value, options }: { name: string; label: string; value?: string; options: [string, string][] }) {
  return (
    <label><span className="label">{label}</span>
      <select className="field" name={name} defaultValue={value ?? ""}>
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </label>
  );
}

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const raw = await searchParams;
  const f = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as Record<string, string | undefined>;
  const [found, total, categories, authors] = await Promise.all([
    listBooks(f),
    db.book.count(),
    db.book.findMany({ where: { category: { not: "" } }, distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } }),
    db.book.findMany({ where: { authorEnglish: { not: "" } }, distinct: ["authorEnglish"], select: { authorEnglish: true }, orderBy: { authorEnglish: "asc" } }),
  ]);
  // Nothing found: offer the closest titles instead of an empty page.
  const close = found.length || !f.q ? [] : await similarBooks(f.q, 6, 0.4);
  const closest = close.length ? (await listBooks({})).filter((b) => close.includes(b.id)).sort((a, b) => close.indexOf(a.id) - close.indexOf(b.id)) : [];
  const books = found.length ? found : closest;
  const filtering = ["language", "category", "author", "status", "lent", "sort"].some((k) => f[k]);
  return (
    <>
      <h1 className="sr-only">Library</h1>
      <SearchForm current={f}>
        <div className="flex gap-2">
          <input className="field" type="search" name="q" defaultValue={f.q} aria-label="Search books" placeholder="Type a title or author" autoComplete="off" />
          <Link href="/scan" className="btn-quiet gap-2" aria-label="Search by camera" title="Search by camera">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13" r="3.5" />
            </svg>
          </Link>
        </div>
        <details open={filtering} className="mt-2">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium">Filter and sort</summary>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <Pick name="language" label="Language" value={f.language} options={[["", "All"], ...Object.entries(LANGUAGES)]} />
            <Pick name="category" label="Category" value={f.category} options={[["", "All"], ...categories.map((c): [string, string] => [c.category, c.category])]} />
            <Pick name="author" label="Author" value={f.author} options={[["", "All"], ...authors.map((a): [string, string] => [a.authorEnglish, a.authorEnglish])]} />
            <Pick name="status" label="Reading" value={f.status} options={[["", "All"], ...Object.entries(STATUSES)]} />
            <Pick name="lent" label="Lending" value={f.lent} options={[["", "All"], ["1", "Lent out"]]} />
            <Pick name="sort" label="Sort by" value={f.sort} options={[["", "Title"], ["author", "Author"], ["new", "Newest added"], ["rating", "Rating"]]} />
          </div>
          <noscript><button className="btn-quiet mt-3">Apply</button></noscript>
        </details>
      </SearchForm>
      <p className="mb-4 flex flex-wrap items-center gap-x-4 text-soft">
        <span role="status">{closest.length ? `No exact match for “${f.q}”. Closest titles:` : found.length === total ? `${total} books` : `${found.length} of ${total} books`}</span>
        {(f.q || filtering) && <Link href="/" className="inline-flex min-h-11 items-center underline">Clear</Link>}
        <a href="/export" className="inline-flex min-h-11 items-center underline">Download as spreadsheet (CSV)</a>
      </p>
      {books.length === 0 ? (
        <p>{total ? "No book matches. Try a shorter word or clear the filters." : <>No books yet. <Link className="underline" href="/books/new">Add the first one</Link>.</>}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {books.map((b) => (
            <li key={b.id}>
              <Link href={`/books/${b.id}`} className="group block">
                <Cover id={b.id} version={b.cover?.updatedAt} title={b.title} />
                <span className="mt-2 line-clamp-3 font-semibold leading-snug group-hover:underline">{b.title}{b.volume ? ` (${b.volume})` : ""}</span>
                {b.titleEnglish && b.titleEnglish !== b.title && <span className="line-clamp-2 text-sm text-soft">{b.titleEnglish}</span>}
                <span className="line-clamp-1 text-sm text-soft">{b.authorEnglish || b.author}</span>
              </Link>
              {b._count.loans > 0 && <span className="text-sm font-medium text-warn">{b.copies > 1 ? `${b._count.loans} of ${b.copies} lent out` : "Lent out"}</span>}
              {b.status !== "TO_READ" && <span className="block text-sm font-medium text-accent">{STATUSES[b.status]}</span>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
