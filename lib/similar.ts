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

/** Fewest typing slips that turn `typed` into `word` or its beginning, as someone may still be typing. */
function slips(typed: string, word: string) {
  let row = Array.from({ length: word.length + 1 }, (_, i) => i);
  for (let i = 1; i <= typed.length; i++) {
    const next = [i];
    for (let j = 1; j <= word.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (typed[i - 1] === word[j - 1] ? 0 : 1));
    row = next;
  }
  return Math.min(...row);
}

/** Books where every typed word is in the title or author, allowing a slip or two in longer words. */
export async function mistypedBooks(text: string, limit = 12) {
  const words = foldWords(text.slice(0, 100)).slice(0, 8);
  if (!words.some((w) => w.length > 3)) return [];
  const books = await db.book.findMany({ select: { id: true, title: true, titleEnglish: true, author: true, authorEnglish: true }, orderBy: { titleEnglish: "asc" } });
  return books.map((b) => {
    const names = foldWords([b.title, b.titleEnglish, b.author, b.authorEnglish].join(" "));
    const score = words.reduce((sum, w) => {
      const best = Math.min(...names.map((n) => slips(w, n)));
      return sum + (best <= (w.length > 7 ? 2 : w.length > 3 ? 1 : 0) ? best : Infinity);
    }, 0);
    return { id: b.id, score };
  }).filter((b) => b.score < Infinity).sort((a, b) => a.score - b.score).slice(0, limit).map((b) => b.id);
}
