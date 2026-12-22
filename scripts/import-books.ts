import "dotenv/config";
import { readFileSync } from "node:fs";
import { db } from "../lib/db";
import { importBooks, refreshSearch } from "../lib/import";

async function main() {
  const { books, repeats } = JSON.parse(readFileSync("data/books.json", "utf8"));
  console.log(`Catalogue: ${books.length + repeats.length} entries = ${books.length} books + ${repeats.length} repeats.`);
  const { added, skipped } = await importBooks(books, (key) => `data/covers/${key}.webp`);
  console.log(`Added ${added}, already imported ${skipped}. To check: ${await db.book.count({ where: { needsReview: true } })}.`);
  console.log(`Search text updated for ${await refreshSearch()} books.`);
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
