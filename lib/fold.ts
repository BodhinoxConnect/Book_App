// Turns Telugu, Hindi and any English spelling of them into one simple form, so
// తులసీదళం, "Tulasi Dalam", "tulaseedalam" and "Thulasidhalam" all compare as equal.

// Telugu and Hindi letters sit in the same order in Unicode, so one table serves both.
const CONSONANTS = "k kh g gh n ch ch j jh ny t th d dh n t th d dh n n p ph b bh m y r r l l l v sh sh s h".split(" ");
const VOWELS = "a a i i u u ru lu e e e ai o o o au".split(" ");
const SIGNS = "a i i u u ru ru e e e ai o o o au".split(" ");

function toLatin(text: string) {
  let out = "", open = false; // open: a consonant that still carries its built-in "a"
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    const at = code >= 0x0c00 && code < 0x0c80 ? code - 0x0c00 : code >= 0x0900 && code < 0x0980 ? code - 0x0900 : -1;
    if (at >= 0x3e && at <= 0x4c) { out += SIGNS[at - 0x3e]; open = false; continue; }
    if (at === 0x4d) { open = false; continue; }
    if (open) { out += "a"; open = false; }
    if (at >= 0x15 && at <= 0x39) { out += CONSONANTS[at - 0x15]; open = true; }
    else if (at >= 0x05 && at <= 0x14) out += VOWELS[at - 0x05];
    else if (at === 0x01 || at === 0x02) out += "m";
    else if (at === 0x03) out += "h";
    else if (at >= 0x66 && at <= 0x6f) out += at - 0x66;
    else out += ch;
  }
  return open ? out + "a" : out;
}

const RULES: [RegExp, string][] = [
  [/x/g, "ks"], [/ck|q/g, "k"], [/z/g, "j"], [/w/g, "v"], [/f/g, "p"],
  [/chh?/g, "ç"], [/c/g, "k"], [/([kgjtdpbsç])h/g, "$1"],
  [/jny|gny|jn|gy/g, "gn"],
  [/ae/g, "e"], [/ee/g, "i"], [/oo/g, "u"], [/ou|au/g, "o"],
  [/(.)\1+/g, "$1"],
  [/m(?=[bçdgjkpstv])/g, "n"], [/ru/g, "ri"], [/mu$/, "m"],
];

/** The simple form of each word in the text. */
export function foldWords(text: string) {
  return toLatin(text.normalize("NFC").replace(/[\u200b-\u200d\ufeff]/g, "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/['’‘]/g, "").split(/[^a-z0-9]+/).filter(Boolean)
    .map((word) => RULES.reduce((w, [from, to]) => w.replace(from, to), word));
}

const pairs = (s: string) => {
  const out = new Map<string, number>();
  for (let i = 0; i < s.length - 1; i++) out.set(s.slice(i, i + 2), (out.get(s.slice(i, i + 2)) ?? 0) + 1);
  return out;
};

/** How alike two folded texts are, from 0 to 1, by the letter pairs they share. */
export function likeness(a: string, b: string) {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const x = pairs(a), y = pairs(b);
  let shared = 0;
  for (const [pair, n] of x) shared += Math.min(n, y.get(pair) ?? 0);
  return (2 * shared) / (a.length + b.length - 2);
}
