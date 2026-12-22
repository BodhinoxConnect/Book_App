const clean = (text: string) =>
  text.normalize("NFKC").toLowerCase().replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
const squash = (text: string) => clean(text).replace(/[\s\-–—.,:'"“”‘’]/g, "");

type Searchable = {
  title: string; titleEnglish: string; author: string; authorEnglish: string;
  category: string; publisher: string; volume: string;
};

/** Text stored with each book. Titles are repeated without spaces, so తులసీదళం also finds తులసీ దళం. */
export function buildSearchText(b: Searchable) {
  const fields = [b.title, b.titleEnglish, b.author, b.authorEnglish, b.category, b.publisher, b.volume];
  return [...fields.map(clean), ...fields.slice(0, 4).map(squash)].filter(Boolean).join(" | ");
}

const literal = (text: string) => text.replace(/[\\%_]/g, "\\$&");

/** Every word must match somewhere, or the whole phrase must match without its spaces. */
export function searchWhere(query: string) {
  const words = clean(query.slice(0, 200)).split(" ").filter(Boolean);
  if (!words.length) return {};
  const whole = squash(query.slice(0, 200));
  return {
    OR: [
      { AND: words.map((w) => ({ searchText: { contains: literal(w) } })) },
      ...(whole ? [{ searchText: { contains: literal(whole) } }] : []),
    ],
  };
}
