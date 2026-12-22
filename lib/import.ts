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
    const file = coverPath(key);
    if (!existsSync(file)) throw new Error(`Missing cover ${file}. Run crop-covers first.`);
    // The corners in the file belong to the cropping step, so only named fields are saved.
    const { title, titleEnglish, author, authorEnglish, language, category, publisher, volume, reviewNote } = book;
    const data = { title, titleEnglish, author, authorEnglish, language, category, publisher, volume, reviewNote };
    await db.$transaction([
      db.importRecord.create({ data: { key } }),
      db.book.create({
        data: {
          ...data, sourcePhoto: photo, needsReview: reviewNote !== "", searchText: buildSearchText(data),
          cover: { create: { data: new Uint8Array(readFileSync(file)) } },
        },
      }),
    ]);
    added++;
  }
  return { added, skipped: entries.length - added };
}
