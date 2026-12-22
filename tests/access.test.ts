import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { db } from "../lib/db";

const base = process.env.BASE_URL!;
const pages = ["/", "/loans", "/review", "/books/new", "/scan"];
let bookId: number, userId: number;

before(async () => {
  bookId = (await db.book.create({ data: { title: "Secret book", cover: { create: { data: new Uint8Array([1]) } } } })).id;
  userId = (await db.user.create({ data: { email: "access@example.invalid", passwordHash: "00:00" } })).id;
  pages.push(`/books/${bookId}`, `/books/${bookId}/edit`);
});
after(async () => {
  await db.book.deleteMany({ where: { id: bookId } });
  await db.$disconnect();
});

const session = async (expiresAt: Date) => {
  const token = randomBytes(16).toString("hex");
  await db.session.create({ data: { tokenHash: createHash("sha256").update(token).digest("hex"), userId, expiresAt } });
  return { cookie: `book_session=${token}` };
};

async function refused(headers: Record<string, string>) {
  for (const page of pages) {
    const r = await fetch(base + page, { headers, redirect: "manual" });
    assert.equal(r.status, 307, page);
    assert.equal(new URL(r.headers.get("location")!, base).pathname, "/login", page);
    assert.ok(!(await r.text()).includes("Secret book"), page);
  }
  assert.equal((await fetch(`${base}/scan/check`, { method: "POST", headers, body: "x" })).status, 401);
  for (const path of [`/covers/${bookId}`, "/export", "/scan/similar?title=Secret%20book"]) assert.equal((await fetch(base + path, { headers })).status, 401, path);
}

test("signed-out, made-up and expired sessions see nothing", async () => {
  await refused({});
  await refused({ cookie: "book_session=made-up" });
  await refused(await session(new Date(Date.now() - 1000)));
});

test("a valid session opens every page", async () => {
  const headers = await session(new Date(Date.now() + 60_000));
  for (const page of [...pages, `/covers/${bookId}`, "/export", "/scan/similar?title=Secret%20book"]) assert.equal((await fetch(base + page, { headers })).status, 200, page);
  assert.equal((await fetch(`${base}/books/999999`, { headers })).status, 404);
});

test("no action works without signing in", async () => {
  const manifest = JSON.parse(readFileSync(".next/server/server-reference-manifest.json", "utf8"));
  const actions = Object.entries(manifest.node as Record<string, { exportedName?: string }>)
    .filter(([, a]) => a.exportedName !== "signIn" && a.exportedName !== "signOut");
  assert.ok(actions.length >= 6, `found ${actions.length} actions`);
  const loan = await db.loan.create({ data: { bookId, borrower: "X", lentOn: new Date() } });
  await db.book.update({ where: { id: bookId }, data: { needsReview: true } });
  const before = [await db.book.findMany(), await db.loan.findMany()];
  for (const [id, { exportedName }] of actions)
    for (const target of [bookId, loan.id]) {
      const r = await fetch(`${base}/login`, { method: "POST", redirect: "manual", headers: { "Next-Action": id, "Content-Type": "text/plain;charset=UTF-8", Origin: base }, body: JSON.stringify([target]) });
      assert.match(r.headers.get("x-action-redirect") ?? r.headers.get("location") ?? "", /\/login/, exportedName);
    }
  assert.deepEqual([await db.book.findMany(), await db.loan.findMany()], before);
});

test("anyone can open the privacy policy", async () => {
  const r = await fetch(`${process.env.BASE_URL}/privacy`, { redirect: "manual" });
  assert.equal(r.status, 200);
  assert.match(await r.text(), /What the app keeps/);
});
