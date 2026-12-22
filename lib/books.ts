import { db } from "./db";
import { cleanIsbn } from "./isbn";
import { LANGUAGES, STATUSES } from "./labels";
import { buildSearchText, searchWhere } from "./search";
import type { Prisma, ReadingStatus } from "@/generated/prisma/client";

export const isStatus = (s: string): s is ReadingStatus => Object.hasOwn(STATUSES, s);

/** A problem to show to the person using the form. */
export class FormError extends Error {}

export type BookInput = {
  title: string; titleEnglish: string; author: string; authorEnglish: string; language: string;
  category: string; publisher: string; volume: string; isbn: string; copies: number; needsReview: boolean;
};

export function parseBook(form: FormData): BookInput {
  const text = (name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
  const title = text("title", 300);
  if (!title) throw new FormError("Enter a title.");
  const language = text("language");
  if (!Object.hasOwn(LANGUAGES, language)) throw new FormError("Choose a language.");
  const copies = Number(text("copies"));
  if (!Number.isInteger(copies) || copies < 1 || copies > 999) throw new FormError("Copies must be between 1 and 999.");
  const isbn = cleanIsbn(text("isbn", 40));
  if (isbn === null) throw new FormError("That ISBN isn't right. It has 10 or 13 digits, or leave it empty.");
  return {
    title, language, copies, isbn,
    titleEnglish: text("titleEnglish", 300), author: text("author"), authorEnglish: text("authorEnglish"),
    category: text("category", 80), publisher: text("publisher"), volume: text("volume", 40),
    needsReview: form.get("needsReview") === "on",
  };
}

const lockBook = (tx: Prisma.TransactionClient, id: number) =>
  tx.$queryRaw<{ copies: number }[]>`SELECT copies FROM "Book" WHERE id = ${id} FOR UPDATE`;

export async function saveBook(id: number | null, input: BookInput, cover: Uint8Array<ArrayBuffer> | null) {
  const data = { ...input, searchText: buildSearchText(input), ...(input.needsReview ? {} : { reviewNote: "" }) };
  return db.$transaction(async (tx) => {
    if (id !== null) {
      if (!(await lockBook(tx, id)).length) throw new FormError("This book no longer exists.");
      const out = await tx.loan.count({ where: { bookId: id, returnedOn: null } });
      if (input.copies < out) throw new FormError(`${out} copies are lent out, so copies can't be fewer than ${out}.`);
    }
    const book = id === null ? await tx.book.create({ data }) : await tx.book.update({ where: { id }, data });
    if (cover)
      await tx.cover.upsert({ where: { bookId: book.id }, create: { bookId: book.id, data: cover }, update: { data: cover } });
    return book.id;
  });
}

export async function lendBook(bookId: number, borrower: string, lentOn: Date, dueOn: Date | null) {
  if (!borrower.trim()) throw new FormError("Enter who is borrowing it.");
  if (dueOn && dueOn < lentOn) throw new FormError("The due date is before the lending date.");
  await db.$transaction(async (tx) => {
    const [book] = await lockBook(tx, bookId);
    if (!book) throw new FormError("This book no longer exists.");
    const out = await tx.loan.count({ where: { bookId, returnedOn: null } });
    if (out >= book.copies) throw new FormError("No copy is free. Mark one as returned first.");
    await tx.loan.create({ data: { bookId, borrower: borrower.trim().slice(0, 200), lentOn, dueOn } });
  });
}

export type Filters = { q?: string; language?: string; category?: string; author?: string; status?: string; lent?: string; sort?: string };

export function listBooks(f: Filters) {
  const where: Prisma.BookWhereInput = {
    ...searchWhere(f.q ?? ""),
    ...(f.language ? { language: f.language } : {}),
    ...(f.category ? { category: f.category } : {}),
    ...(f.author ? { authorEnglish: f.author } : {}),
    ...(f.status && isStatus(f.status) ? { status: f.status } : {}),
    ...(f.lent ? { loans: { some: { returnedOn: null } } } : {}),
  };
  const orderBy: Prisma.BookOrderByWithRelationInput[] =
    f.sort === "author" ? [{ authorEnglish: "asc" }, { titleEnglish: "asc" }]
    : f.sort === "new" ? [{ id: "desc" }]
    : f.sort === "rating" ? [{ rating: { sort: "desc", nulls: "last" } }, { titleEnglish: "asc" }]
    : [{ titleEnglish: "asc" }, { title: "asc" }];
  return db.book.findMany({
    where, orderBy,
    select: {
      id: true, title: true, titleEnglish: true, author: true, authorEnglish: true, language: true, category: true, volume: true, status: true,
      copies: true, needsReview: true, cover: { select: { updatedAt: true } },
      _count: { select: { loans: { where: { returnedOn: null } } } },
    },
  });
}
