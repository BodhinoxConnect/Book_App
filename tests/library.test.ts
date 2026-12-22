import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { lendBook, listBooks, parseBook, saveBook } from "../lib/books";
import { csv } from "../lib/csv";
import { parseDay } from "../lib/dates";
import { db } from "../lib/db";
import { choices, countBooks, TRAITS } from "../lib/facets";
import { importBooks, refreshSearch } from "../lib/import";
import { cleanIsbn } from "../lib/isbn";
import { checkLogin } from "../lib/login";
import { hashPassword, verifyPassword } from "../lib/password";
import { mistypedBooks, similarBooks } from "../lib/similar";

const { books, repeats } = JSON.parse(readFileSync("data/books.json", "utf8"));
const cover = (key: string) => `data/covers/${key}.webp`;
const day = (s: string) => parseDay(s)!;
const titles = async (q: string) => (await listBooks({ q })).map((b) => b.titleEnglish);
after(() => db.$disconnect());

test("the catalogue covers all 32 photos and every repeat points to a real book", () => {
  const all = [...books, ...repeats];
  assert.equal(new Set(all.map((b) => b.photo).filter(Boolean)).size, 32);
  assert.equal(new Set(all.map((b) => b.key)).size, all.length);
  const keys = new Set(books.map((b: { key: string }) => b.key));
  assert.ok(repeats.every((r: { sameAs: string }) => keys.has(r.sameAs)));
});

test("importing twice adds nothing, keeps edits and doesn't bring back deleted books", async () => {
  assert.deepEqual(await importBooks(books, cover), { added: books.length, skipped: 0 });
  assert.equal(await db.cover.count(), books.filter((b: { photo: string }) => b.photo).length);
  const [first, second] = await db.book.findMany({ orderBy: { id: "asc" }, take: 2 });
  await db.book.update({ where: { id: first.id }, data: { notes: "mine" } });
  await db.book.delete({ where: { id: second.id } });
  assert.deepEqual(await importBooks(books, cover), { added: 0, skipped: books.length });
  assert.equal(await db.book.count(), books.length - 1);
  assert.equal((await db.book.findUnique({ where: { id: first.id } }))?.notes, "mine");
});

test("search works in Telugu, Hindi and English, in any case and spacing", async () => {
  assert.equal((await titles("తులసీదళం")).length, 3); // also finds the one printed as తులసీ దళం
  assert.equal((await titles("తులసీ దళం")).length, 3);
  assert.deepEqual(await titles("KRISHNAMURTI"), await titles("krishnamurti"));
  assert.ok((await titles("Krishnamurti")).length >= 7);
  assert.deepEqual(await titles("morrie albom"), ["Tuesdays with Morrie"]);
  assert.equal((await titles("शाकाहारिता")).length, 1);
  assert.deepEqual(await titles("%"), ["Live 100%: Sampurnanga Jeevinchadam Ela?"]); // a plain character, not "anything"
  assert.equal((await titles("_")).length, 0);
  assert.equal((await titles("no such book")).length, 0);
});

test("English spellings of Telugu titles find the book", async () => {
  // Spellings from the owner's own typed list, plus everyday ones.
  for (const [typed, title] of [
    ["tulaseedalam", "Tulasi Dalam"], ["Thulasidhalam", "Tulasi Dalam"], ["aadhyaatmika shaastram", "Adhyatmika Shastram"],
    ["atyamta prabhaavavamtula", "7 Habits"], ["maanavuniloni chedu", "Manavuniloni Chedu"], ["shvaasa", "Shwasa (The Source of Life)"],
    ["samaadhyaanam", "Samadhyanam"], ["krishnamoorthi", ""],
  ]) {
    const found = await titles(typed);
    assert.ok(found.length > 0 && found.some((t) => t.includes(title)), `${typed}: ${found.join(", ")}`);
  }
});

test("a mistyped title still leads to the book, and new titles don't warn", async () => {
  const best = async (text: string, least?: number) => {
    const [id] = await similarBooks(text, 1, least);
    return id ? (await db.book.findUniqueOrThrow({ where: { id } })).titleEnglish : null;
  };
  assert.match((await best("Tuesday with Mory", 0.4))!, /Tuesdays with Morrie/);
  assert.match((await best("Psycology of Mony", 0.4))!, /Psychology of Money/);
  assert.equal(await best("The Great Gatsby", 0.65), null);
});

test("one mistyped word or author name still finds the book", async () => {
  const found = async (text: string) =>
    (await db.book.findMany({ where: { id: { in: await mistypedBooks(text) } } })).map((b) => `${b.titleEnglish} ${b.authorEnglish}`).join(" | ");
  assert.match(await found("hawkng"), /Stephen Hawking/);
  assert.match(await found("hawkng brief"), /Brief History of Time/);
  assert.match(await found("krishnmurti"), /Krishnamurti/);
  assert.match(await found("tuesdys"), /Tuesdays with Morrie/);
  assert.equal(await found("Great Gatsby"), "");
  assert.equal(await found("abc"), "");
});

test("filter counts match the books each choice shows", async () => {
  const traits = (await listBooks({})).map((b) => ({ language: b.language, category: b.category, author: b.authorEnglish, status: b.status, lent: b._count.loans ? "1" : "" }));
  const chosen = { language: "te" };
  const options = TRAITS.flatMap((t) => choices(traits, chosen, t).map((o) => ({ t, ...o })));
  assert.ok(options.length > 50);
  for (const o of options) {
    const wanted = { ...chosen, [o.t]: o.value };
    assert.equal((await listBooks(wanted)).length, o.count, `${o.t}: ${o.value}`);
    assert.equal(countBooks(traits, wanted), o.count);
  }
});

test("old search text is rebuilt without touching the book", async () => {
  const b = await db.book.findFirstOrThrow({ where: { titleEnglish: "Tuesdays with Morrie" } });
  await db.$executeRaw`UPDATE "Book" SET "searchText" = 'old' WHERE "id" = ${b.id}`;
  assert.equal(await refreshSearch(), 1);
  assert.deepEqual(await db.book.findUnique({ where: { id: b.id } }), b);
  assert.equal(await refreshSearch(), 0);
});

test("ISBN numbers are checked and stored in one form", () => {
  assert.equal(cleanIsbn("978-0-06-231500-7"), "9780062315007");
  assert.equal(cleanIsbn("0-306-40615-2"), "9780306406157");
  assert.equal(cleanIsbn("080442957X"), "9780804429573");
  assert.equal(cleanIsbn(""), "");
  for (const bad of ["9780062315008", "0306406153", "8901234567894", "abc"]) assert.equal(cleanIsbn(bad), null, bad);
});

test("a book can't be lent more often than there are copies, even at the same moment", async () => {
  const input = { title: "Loan test", titleEnglish: "", author: "", authorEnglish: "", language: "en", category: "", publisher: "", volume: "", isbn: "", copies: 2, needsReview: false };
  const id = await saveBook(null, input, null);
  const results = await Promise.allSettled([1, 2, 3, 4].map((n) => lendBook(id, `Friend ${n}`, day("2026-12-01"), null)));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 2);
  await assert.rejects(saveBook(id, { ...input, copies: 1 }, null), /2 copies are lent out/);
  const loan = await db.loan.findFirstOrThrow({ where: { bookId: id } });
  await db.loan.update({ where: { id: loan.id }, data: { returnedOn: day("2026-12-05") } });
  await assert.rejects(lendBook(id, "Friend", day("2026-12-06"), day("2026-12-05")), /before/);
  await lendBook(id, "Friend 5", day("2026-12-06"), day("2026-12-20"));
  await db.book.delete({ where: { id } });
});

test("bad form values are refused", () => {
  const form = (values: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries({ title: "T", language: "te", copies: "1", ...values })) f.set(k, v); return f; };
  assert.equal(parseBook(form({})).title, "T");
  const wrong: Record<string, string>[] = [{ title: "  " }, { language: "constructor" }, { copies: "0" }, { copies: "1.5" }, { copies: "x" }];
  for (const bad of wrong) assert.throws(() => parseBook(form(bad)));
  assert.equal(parseDay("2026-02-30"), null);
});

test("passwords are checked and repeated failures are blocked", async () => {
  const stored = await hashPassword("test-only-password");
  assert.ok(await verifyPassword("test-only-password", stored));
  assert.ok(!(await verifyPassword("other", stored)));
  const user = await db.user.create({ data: { email: "owner@example.invalid", passwordHash: stored } });
  assert.deepEqual(await checkLogin(" Owner@Example.invalid ", "test-only-password", "a"), { userId: user.id });
  for (let i = 0; i < 8; i++) assert.match((await checkLogin("owner@example.invalid", "wrong", "b")).error!, /Wrong/);
  assert.match((await checkLogin("owner@example.invalid", "test-only-password", "b")).error!, /Too many/);
  assert.deepEqual(await checkLogin("owner@example.invalid", "test-only-password", "c"), { userId: user.id });
});

test("the spreadsheet can't run formulas", () => {
  assert.equal(csv([["=1+1", 'a "b", c', 3]]), '\ufeff\'=1+1,"a ""b"", c",3');
});
