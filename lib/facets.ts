import { LANGUAGES, STATUSES } from "./labels";

/** The parts of a book that the filter panel can choose by. */
export type Traits = { language: string; category: string; author: string; status: string; lent: string };
export type Chosen = Partial<Traits>;
export const TRAITS = ["language", "category", "author", "status", "lent"] as const;

const fits = (book: Traits, chosen: Chosen, except?: keyof Traits) => TRAITS.every((t) => t === except || !chosen[t] || book[t] === chosen[t]);

export const countBooks = (books: Traits[], chosen: Chosen) => books.filter((b) => fits(b, chosen)).length;

/** Every choice of one kind with the number of books it would show next to the other choices, most common first. */
export function choices(books: Traits[], chosen: Chosen, trait: keyof Traits) {
  const all = new Map<string, { count: number; total: number }>();
  for (const book of books) {
    if (!book[trait]) continue;
    const entry = all.get(book[trait]) ?? { count: 0, total: 0 };
    entry.total++;
    if (fits(book, chosen, trait)) entry.count++;
    all.set(book[trait], entry);
  }
  // Ordered by the whole library, so buttons don't jump around while choosing.
  return [...all].map(([value, n]) => ({ value, ...n })).sort((a, b) => b.total - a.total || a.value.localeCompare(b.value));
}

export const traitText = (trait: keyof Traits, value: string) =>
  trait === "language" ? LANGUAGES[value] ?? value : trait === "status" ? (STATUSES as Record<string, string>)[value] ?? value : trait === "lent" ? "Lent out" : value;
