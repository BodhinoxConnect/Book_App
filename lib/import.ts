import { existsSync, readFileSync } from "node:fs";
import { db } from "./db";
import { buildSearchText } from "./search";

type Entry = {
  key: string; title: string; titleEnglish: string; author: string; authorEnglish: string; language: string;
  category: string; publisher: string; volume: string; reviewNote: string; photo: string;
};

/** Adds only books that were never imported before. Existing books are never changed, deleted ones never return. */
export async function importBooks(entries: Entry[], coverPath: (key: string) => string) {
  const done = new Set((await db.importRecord.findMany()).map((r) => r.key));
  let added = 0;
  for (const { key, photo, ...book } of entries.filter((e) => !done.has(e.key))) {
    // Books taken from the owner's typed list have no photo, so they have no cover yet.
    const file = photo ? coverPath(key) : null;
    if (file && !existsSync(file)) throw new Error(`Missing cover ${file}. Run crop-covers first.`);
    // The corners in the file belong to the cropping step, so only named fields are saved.
    const { title, titleEnglish, author, authorEnglish, language, category, publisher, volume, reviewNote } = book;
    const data = { title, titleEnglish, author, authorEnglish, language, category, publisher, volume, reviewNote };
    await db.$transaction([
      db.importRecord.create({ data: { key } }),
      db.book.create({
        data: {
          ...data, sourcePhoto: photo, needsReview: reviewNote !== "", searchText: buildSearchText(data),
          ...(file ? { cover: { create: { data: new Uint8Array(readFileSync(file)) } } } : {}),
        },
      }),
    ]);
    added++;
  }
  return { added, skipped: entries.length - added };
}

/** Rebuilds the stored search text where the rules in search.ts have changed since the book was saved. */
export async function refreshSearch() {
  let changed = 0;
  for (const b of await db.book.findMany({ omit: { notes: true } })) {
    const searchText = buildSearchText(b);
    // Only if the row still holds what was read, so an edit made at this moment isn't overwritten.
    if (searchText !== b.searchText)
      changed += await db.$executeRaw`UPDATE "Book" SET "searchText" = ${searchText} WHERE "id" = ${b.id} AND "searchText" = ${b.searchText}`;
  }
  return changed;
}
