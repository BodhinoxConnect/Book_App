"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { choices, countBooks, TRAITS, traitText, type Chosen, type Traits } from "@/lib/facets";
import { Icon } from "./icon";

const GROUPS = [["language", "Language"], ["status", "Reading"], ["category", "Category"], ["lent", "Lending"]] as const;
const FEW = 6;

/** The Filter button with its panel, the sorting, and the chosen filters, each with a cross to remove it. */
export function Filters({ books, current, sort }: { books: Traits[]; current: Chosen; sort: string }) {
  const router = useRouter();
  const panel = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Chosen>(current);
  const [name, setName] = useState("");
  const [every, setEvery] = useState(false);
  const [pending, start] = useTransition();

  const show = (chosen: Chosen, order = sort) => {
    const query = new URLSearchParams();
    // What is in the search box now, even if its results aren't on the page yet.
    const typed = document.querySelector<HTMLInputElement>('input[name="q"]')?.value.trim();
    if (typed) query.set("q", typed);
    for (const t of TRAITS) if (chosen[t]) query.set(t, chosen[t]);
    if (order) query.set("sort", order);
    start(() => router.replace(query.size ? `/?${query}` : "/", { scroll: false }));
  };
  const toggle = (trait: keyof Traits, value: string) => setDraft((d) => ({ ...d, [trait]: d[trait] === value ? undefined : value }));
  const active = TRAITS.filter((t) => current[t]);
  const count = countBooks(books, draft);
  const authors = choices(books, draft, "author").filter((a) => a.count || a.value === draft.author)
    .filter((a) => a.value.toLowerCase().includes(name.trim().toLowerCase()))
    .sort((a, b) => Number(b.value === draft.author) - Number(a.value === draft.author));
  const shown = every || name.trim() ? authors : authors.slice(0, FEW);

  return (
    <div className="mx-auto mb-5 flex max-w-2xl flex-wrap items-center gap-2" aria-busy={pending}>
      <button type="button" className="chip-button" aria-haspopup="dialog"
        onClick={() => { setDraft(current); setName(""); setEvery(false); panel.current?.showModal(); }}>
        <Icon name="filter" size={18} />Filter
      </button>
      <select className="chip" aria-label="Sort" value={sort} onChange={(e) => show(current, e.target.value)}>
        <option value="">Sort: Title</option><option value="author">Sort: Author</option>
        <option value="new">Sort: Newest</option><option value="rating">Sort: Rating</option>
      </select>
      {active.map((t) => (
        <button key={t} type="button" className="chip-button" data-on onClick={() => show({ ...current, [t]: undefined })}
          aria-label={`Remove filter: ${traitText(t, current[t]!)}`}>
          <span className="max-w-44 truncate">{traitText(t, current[t]!)}</span><Icon name="close" size={16} />
        </button>
      ))}
      <dialog ref={panel} className="sheet overflow-hidden p-0" aria-label="Filter books"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="flex max-h-[82dvh] flex-col">
          <div className="flex items-center justify-between pb-2 pl-6 pr-3 pt-4">
            <h2 className="text-xl font-bold">Filter</h2>
            <button type="button" className="min-h-12 rounded-full px-4 font-semibold text-accent disabled:opacity-40"
              disabled={!TRAITS.some((t) => draft[t])} onClick={() => setDraft({})}>Clear all</button>
          </div>
          <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-6 pb-5">
            {GROUPS.map(([trait, label]) => {
              const options = choices(books, draft, trait);
              return options.length > 0 && (
                <section key={trait} aria-label={label}>
                  <h3 className="mb-2.5 text-sm font-semibold text-soft">{label}</h3>
                  <div className="flex flex-wrap gap-2">
                    {options.map((o) => {
                      const on = draft[trait] === o.value;
                      return (
                        <button key={o.value} type="button" className="chip-button" data-on={on || undefined} aria-pressed={on}
                          disabled={!o.count && !on} onClick={() => toggle(trait, o.value)}>
                          {traitText(trait, o.value)}<span className="font-normal opacity-70">{o.count}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
            <section aria-label="Author">
              <h3 className="mb-2.5 text-sm font-semibold text-soft">Author</h3>
              <input type="search" className="field" placeholder="Find an author" aria-label="Find an author" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
              <ul className="mt-2 divide-y divide-line">
                {shown.map((a) => {
                  const on = draft.author === a.value;
                  return (
                    <li key={a.value}>
                      <button type="button" aria-pressed={on} onClick={() => toggle("author", a.value)}
                        className={`flex min-h-12 w-full items-center justify-between gap-4 px-1 text-left ${on ? "font-semibold text-accent" : ""}`}>
                        <span className="min-w-0 truncate">{a.value}</span>
                        <span className="flex shrink-0 items-center gap-2 text-sm text-soft">{a.count}{on && <Icon name="check" size={20} />}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {!authors.length && <p className="px-1 py-3 text-soft">No author found.</p>}
              {shown.length < authors.length && <button type="button" className="min-h-12 px-1 font-semibold text-accent" onClick={() => setEvery(true)}>Show all {authors.length} authors</button>}
            </section>
          </div>
          <div className="border-t border-line p-4">
            <button type="button" className="btn w-full" disabled={!count} onClick={() => { panel.current?.close(); show(draft); }}>
              {count ? `Show ${count} ${count === 1 ? "book" : "books"}` : "No books match"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
