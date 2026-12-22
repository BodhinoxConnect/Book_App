import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import sharp from "sharp";
import { writeBarcode } from "zxing-wasm/full";
import { db } from "../lib/db";
import { importBooks } from "../lib/import";
import type { ScanResult } from "../lib/scan";

const base = process.env.BASE_URL!;
const { books } = JSON.parse(readFileSync("data/books.json", "utf8"));
const file = (key: string) => `data/covers/${key}.webp`;
let cookie = "";

const send = async (picture: Uint8Array, live = false) =>
  fetch(`${base}/scan/check${live ? "?live" : ""}`, { method: "POST", headers: { cookie }, body: new Uint8Array(picture) });
const scan = async (picture: Uint8Array, live = false) => {
  const r = await send(picture, live);
  assert.equal(r.status, 200, await r.clone().text());
  return (await r.json()) as ScanResult;
};
/** The cover as a phone might see it: turned, smaller, a little blurred and darker, on a plain table. */
const snapshot = async (key: string) => {
  const cover = await sharp(file(key)).resize({ width: 300 }).rotate(12, { background: "#705a48" }).modulate({ brightness: 0.8 }).blur(0.6).toBuffer();
  return sharp({ create: { width: 640, height: 760, channels: 3, background: "#705a48" } }).composite([{ input: cover }]).jpeg({ quality: 75 }).toBuffer();
};
const idOf = async (key: string) => {
  const { title, titleEnglish, volume, photo } = books.find((b: { key: string }) => b.key === key);
  return (await db.book.findFirstOrThrow({ where: { title, titleEnglish, volume, sourcePhoto: photo } })).id;
};

before(async () => {
  await importBooks(books, file);
  const token = randomBytes(16).toString("hex");
  const user = await db.user.create({ data: { email: "scan@example.invalid", passwordHash: "00:00" } });
  await db.session.create({ data: { userId: user.id, expiresAt: new Date(Date.now() + 600_000), tokenHash: createHash("sha256").update(token).digest("hex") } });
  cookie = `book_session=${token}`;
});
after(() => db.$disconnect());

test("a photo of an owned book finds that book", async () => {
  for (const key of ["a1-8", "a7-4", "b1-1", "a18-5"]) {
    const r = await scan(await snapshot(key), true);
    assert.equal(r.status, "found", key);
    assert.ok(r.status === "found" && r.books[0].id === (await idOf(key)), key);
  }
});

test("a book that isn't in the collection is not called owned, until it is added", async () => {
  const id = await idOf("a1-8");
  const cover = await db.cover.findUniqueOrThrow({ where: { bookId: id } });
  await db.cover.delete({ where: { bookId: id } });
  const photo = await snapshot("a1-8");
  assert.notEqual((await scan(photo)).status, "found");
  await db.cover.create({ data: { bookId: id, data: cover.data } });
  const r = await scan(photo);
  assert.ok(r.status === "found" && r.books[0].id === id);
});

test("an empty photo is unclear, and a file that isn't a picture is refused", async () => {
  const blank = await sharp({ create: { width: 600, height: 800, channels: 3, background: "#888" } }).jpeg().toBuffer();
  assert.equal((await scan(blank)).status, "unclear");
  assert.equal((await send(Buffer.from("not a picture"))).status, 400);
  assert.equal((await send(new Uint8Array())).status, 400);
});

test("a barcode finds the book with that ISBN", async () => {
  const { image } = await writeBarcode("9780306406157", { format: "EAN-13", scale: 4 });
  const bars = await sharp(Buffer.from(await image!.arrayBuffer())).flatten({ background: "white" }).extend({ top: 60, bottom: 60, left: 60, right: 60, background: "white" }).jpeg().toBuffer();
  const id = await idOf("b1-1");
  await db.book.update({ where: { id }, data: { isbn: "9780306406157" } });
  const r = await scan(bars, true);
  assert.ok(r.status === "found" && r.by === "barcode" && r.books[0].id === id);
});
