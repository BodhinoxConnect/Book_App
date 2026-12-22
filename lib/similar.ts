import { db } from "./db";
import { foldWords, likeness } from "./fold";

/** Books whose title is close to this one, best first, even when it is spelled differently. */
export async function similarBooks(text: string, limit = 6, least = 0.5) {
  const words = foldWords(text.slice(0, 300)), wanted = words.join("");
  if (wanted.length < 4) return [];
  const books = await db.book.findMany({ select: { id: true, title: true, titleEnglish: true } });
  return books.map((b) => {
    // The main title is also compared alone, without a subtitle or a translation in brackets.
    const names = [b.title, b.titleEnglish].flatMap((t) => [t, t.split(/[:(]/)[0]]).map((t) => foldWords(t).join("")).filter(Boolean);
    return { id: b.id, score: Math.max(...names.map((n) => likeness(wanted, n)), 0) };
  }).filter((b) => b.score >= least).sort((a, b) => b.score - a.score).slice(0, limit).map((b) => b.id);
}
