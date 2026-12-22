import { foldWords } from "./fold";

const clean = (text: string) =>
  text.normalize("NFKC").toLowerCase().replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
const squash = (text: string) => clean(text).replace(/[\s\-–—.,:'"“”‘’]/g, "");

type Searchable = {
  title: string; titleEnglish: string; author: string; authorEnglish: string;
  category: string; publisher: string; volume: string; isbn?: string;
};

/**
 * Text stored with each book: as written, without spaces (so తులసీదళం also finds తులసీ దళం),
 * and in the simple form from fold.ts (so "tulaseedalam" finds both).
 */
export function buildSearchText(b: Searchable) {
  const fields = [b.title, b.titleEnglish, b.author, b.authorEnglish, b.category, b.publisher, b.volume, b.isbn ?? ""];
  const names = fields.slice(0, 4);
  return [...new Set([
    ...fields.map(clean), ...names.map(squash),
    ...names.map((f) => foldWords(f).join(" ")), ...names.map((f) => foldWords(f).join("")),
  ])].filter(Boolean).join(" | ");
}

const literal = (text: string) => text.replace(/[\\%_]/g, "\\$&");
const has = (text: string) => ({ searchText: { contains: literal(text) } });

/** Every word must match somewhere, in any spelling, or the whole phrase must match without its spaces. */
export function searchWhere(query: string) {
  const short = query.slice(0, 200);
  const words = clean(short).split(" ").filter(Boolean);
  if (!words.length) return {};
  const whole = squash(short), folded = foldWords(short), foldedWhole = folded.join("");
  return {
    OR: [
      { AND: words.map(has) },
      ...(whole ? [has(whole)] : []),
      ...(foldedWhole.length > 1 ? [{ AND: folded.map(has) }, has(foldedWhole)] : []),
    ],
  };
}
