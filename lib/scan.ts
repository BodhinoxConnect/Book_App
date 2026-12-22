import { readIsbn } from "./barcode";
import { db } from "./db";
import { lookUp, type Details } from "./lookup";
import { matchCover, SURE } from "./match";
import { similarBooks } from "./similar";

/** What the scan page shows for a book. */
export type Card = { id: number; title: string; titleEnglish: string; author: string; volume: string; copies: number; lent: number; cover: string | null };
export type ScanResult =
  | { status: "found"; by: "cover" | "barcode"; books: Card[] } // the first is the match, the rest look alike
  | { status: "possible"; books: Card[] }
  | { status: "barcode"; isbn: string; details: Details | null; books: Card[] }
  | { status: "none" }
  | { status: "unclear" };

/** The cards for these books, in the same order. */
export async function cards(ids: number[]): Promise<Card[]> {
  const rows = await db.book.findMany({
    where: { id: { in: ids } },
    include: { cover: { select: { updatedAt: true } }, _count: { select: { loans: { where: { returnedOn: null } } } } },
  });
  return ids.flatMap((id) => rows.filter((b) => b.id === id)).map((b) => ({
    id: b.id, title: b.title, titleEnglish: b.titleEnglish, author: b.authorEnglish || b.author, volume: b.volume, copies: b.copies,
    lent: b._count.loans, cover: b.cover ? `/covers/${b.id}?v=${b.cover.updatedAt.getTime()}` : null,
  }));
}

export async function scan(photo: Uint8Array, live: boolean): Promise<ScanResult> {
  const isbn = await readIsbn(photo);
  if (isbn) {
    const known = await db.book.findMany({ where: { isbn }, select: { id: true } });
    if (known.length) return { status: "found", by: "barcode", books: await cards(known.map((b) => b.id)) };
    const details = await lookUp(isbn);
    return { status: "barcode", isbn, details, books: details ? await cards(await similarBooks(details.title, 3, 0.65)) : [] };
  }
  const hits = await matchCover(photo, !live);
  if (hits === "unclear") return { status: "unclear" };
  if (!hits.length) return { status: "none" };
  const best = hits[0].score;
  if (best >= SURE) return { status: "found", by: "cover", books: await cards(hits.filter((h) => h.score >= Math.max(SURE, best * 0.4)).slice(0, 4).map((h) => h.id)) };
  return { status: "possible", books: await cards(hits.slice(0, 4).map((h) => h.id)) };
}
