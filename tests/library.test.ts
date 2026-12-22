import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { lendBook, listBooks, parseBook, saveBook } from "../lib/books";
import { csv } from "../lib/csv";
import { parseDay } from "../lib/dates";
import { db } from "../lib/db";
import { importBooks } from "../lib/import";
import { checkLogin } from "../lib/login";
import { hashPassword, verifyPassword } from "../lib/password";

const { books, repeats } = JSON.parse(readFileSync("data/books.json", "utf8"));
const cover = (key: string) => `data/covers/${key}.webp`;
const day = (s: string) => parseDay(s)!;
const titles = async (q: string) => (await listBooks({ q })).map((b) => b.titleEnglish);
after(() => db.$disconnect());

test("the catalogue covers all 32 photos and every repeat points to a real book", () => {
  const all = [...books, ...repeats];
  assert.equal(new Set(all.map((b) => b.photo)).size, 32);
  assert.equal(new Set(all.map((b) => b.key)).size, all.length);
  const keys = new Set(books.map((b: { key: string }) => b.key));
  assert.ok(repeats.every((r: { sameAs: string }) => keys.has(r.sameAs)));
});

test("importing twice adds nothing, keeps edits and doesn't bring back deleted books", async () => {
  assert.deepEqual(await importBooks(books, cover), { added: books.length, skipped: 0 });
  assert.equal(await db.cover.count(), books.length);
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

test("a book can't be lent more often than there are copies, even at the same moment", async () => {
  const input = { title: "Loan test", titleEnglish: "", author: "", authorEnglish: "", language: "en", category: "", publisher: "", volume: "", copies: 2, needsReview: false };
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
