/** The 13-digit form of an ISBN, "" when empty, or null when it is wrong. */
export function cleanIsbn(text: string): string | null {
  const s = text.replace(/[\s-]/g, "").toUpperCase();
  if (!s) return "";
  if (/^\d{9}[\dX]$/.test(s)) {
    const sum = [...s].reduce((t, c, i) => t + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
    if (sum % 11) return null;
    const core = `978${s.slice(0, 9)}`;
    return core + ((10 - (weigh(core) % 10)) % 10);
  }
  return /^97[89]\d{10}$/.test(s) && weigh(s) % 10 === 0 ? s : null;
}
const weigh = (digits: string) => [...digits].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0);
