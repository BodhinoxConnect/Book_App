import Link from "next/link";
import { pickNext, signOut } from "@/app/actions";
import { AppBar } from "@/components/app-bar";
import { Cover } from "@/components/cover";
import { Icon } from "@/components/icon";
import { Flying, Slide } from "@/components/motion";
import { Opening } from "@/components/opening";
import { SearchForm } from "@/components/search-form";
import { requireUser } from "@/lib/auth";
import { listBooks } from "@/lib/books";
import { db } from "@/lib/db";
import { LANGUAGES, STATUSES } from "@/lib/labels";
import { mistypedBooks, similarBooks } from "@/lib/similar";

function Pick({ name, label, value, options }: { name: string; label: string; value?: string; options: [string, string][] }) {
  return (
    <select className="chip" name={name} aria-label={label} defaultValue={value ?? ""}>
      <option value="">{label}</option>
      {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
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
  // Nothing found: offer the closest books instead of an empty page.
  const close = found.length || !f.q ? [] : [...new Set((await Promise.all([mistypedBooks(f.q), similarBooks(f.q, 6, 0.4)])).flat())];
  const closest = close.length ? (await listBooks({})).filter((b) => close.includes(b.id)).sort((a, b) => close.indexOf(a.id) - close.indexOf(b.id)) : [];
  const books = found.length ? found : closest;
  const filtering = Boolean(f.q) || ["language", "category", "author", "status", "lent", "sort"].some((k) => f[k]);
  const reading = filtering ? [] : found.filter((b) => b.status === "READING").slice(0, 12);
  const onShelf = new Set(reading.map((b) => b.id));
  const picture = (b: (typeof books)[number]) => <Flying id={b.id}><span className="block" data-cover={b.id}><Cover id={b.id} version={b.cover?.updatedAt} title={b.title} /></span></Flying>;
  return (
    <Slide><div data-page="/">
      <AppBar title="My books" note={`${total} books`}>
        <Link href="/books/new" transitionTypes={["nav-forward"]} className="round" aria-label="Add book" title="Add book"><Icon name="plus" /></Link>
        <button type="button" className="round" popoverTarget="more" aria-label="More options" title="More options"><Icon name="more" /></button>
      </AppBar>
      <div id="more" popover="auto" className="menu">
        <form action={pickNext}><button className="menu-item"><Icon name="dice" />Pick my next read</button></form>
        <a href="/export" className="menu-item"><Icon name="download" />Download as spreadsheet</a>
        <a href="/privacy" className="menu-item"><Icon name="check" />Privacy policy</a>
        <form action={signOut}><button className="menu-item"><Icon name="out" />Sign out</button></form>
      </div>
      <SearchForm current={f}>
        <div className="relative mx-auto max-w-2xl">
          <span className="pointer-events-none absolute inset-y-0 left-5 flex items-center text-soft"><Icon name="search" size={22} /></span>
          <input className="h-14 w-full rounded-full bg-card pl-13 pr-16 text-base placeholder:text-soft" type="search" name="q" defaultValue={f.q} aria-label="Search books" placeholder="Title or author" autoComplete="off" />
          <Link href="/scan" transitionTypes={["nav-forward"]} className="round absolute right-1 top-1 text-accent" aria-label="Search by camera" title="Search by camera"><Icon name="camera" /></Link>
        </div>
        <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] lg:justify-center">
          <Pick name="sort" label="Sort: Title" value={f.sort} options={[["author", "Sort: Author"], ["new", "Sort: Newest"], ["rating", "Sort: Rating"]]} />
          <Pick name="language" label="All languages" value={f.language} options={Object.entries(LANGUAGES)} />
          <Pick name="category" label="All categories" value={f.category} options={categories.map((c) => [c.category, c.category])} />
          <Pick name="author" label="All authors" value={f.author} options={authors.map((a) => [a.authorEnglish, a.authorEnglish])} />
          <Pick name="status" label="Any status" value={f.status} options={Object.entries(STATUSES)} />
          <Pick name="lent" label="All books" value={f.lent} options={[["1", "Lent out"]]} />
          <noscript><button className="btn-quiet">Apply</button></noscript>
        </div>
      </SearchForm>
      {reading.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 px-1 text-xl font-bold">Reading now</h2>
          <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none]">
            {reading.map((b) => (
              <li key={b.id} className="w-26 shrink-0 snap-start scroll-ml-4">
                <Link href={`/books/${b.id}`} transitionTypes={["nav-forward"]} className="press block rounded-[18px]">
                  <span className="relative block">{picture(b)}<Opening /></span>
                  <span className="mt-2 line-clamp-2 text-sm font-semibold leading-snug">{b.title}</span>
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="px-1 text-xl font-bold">All books</h2>
        </section>
      )}
      <div className={`flex items-center justify-between gap-3 px-1 ${filtering ? "mb-3 min-h-12" : ""}`}>
        <p role="status" className="text-soft">{!filtering ? "" : closest.length ? `No exact match for “${f.q}”. Closest books:` : `${found.length} of ${total} books`}</p>
        {filtering && <Link href="/" className="inline-flex min-h-12 items-center rounded-full px-3 font-semibold text-accent">Clear</Link>}
      </div>
      {books.length === 0 ? (
        <p className="card text-center">{total ? "No book matches. Try a shorter word or clear the filters." : <>No books yet. <Link className="font-semibold text-accent" href="/books/new">Add the first one</Link>.</>}</p>
      ) : (
        <ul className="books grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {books.map((b) => {
            const lent = b._count.loans;
            const badge = lent ? (b.copies > 1 ? `${lent} of ${b.copies} lent out` : "Lent out") : b.status !== "TO_READ" ? STATUSES[b.status] : "";
            return (
              <li key={b.id} className="reveal">
                <Link href={`/books/${b.id}`} transitionTypes={["nav-forward"]} className="press block rounded-[18px]">
                  <span className="relative block">
                    {onShelf.has(b.id) ? <Cover id={b.id} version={b.cover?.updatedAt} title={b.title} /> : picture(b)}
                    <Opening />
                    {badge && <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{badge}</span>}
                  </span>
                  <span className="mt-3 line-clamp-2 px-1 font-semibold leading-snug">{b.title}{b.volume ? ` (${b.volume})` : ""}</span>
                  {b.titleEnglish && b.titleEnglish !== b.title && <span className="line-clamp-1 px-1 text-sm text-soft">{b.titleEnglish}</span>}
                  <span className="line-clamp-1 px-1 text-sm text-soft">{b.authorEnglish || b.author}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div></Slide>
  );
}
