import { cleanIsbn } from "./isbn";

export type Details = { title: string; author: string; publisher: string; language: string };

const LANGUAGE: Record<string, string> = { eng: "en", en: "en", tel: "te", te: "te", hin: "hi", hi: "hi" };
const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const list = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);

async function get(url: string) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch {
    return null; // Offline or slow: the book can still be added by hand.
  }
}

/** Looks the ISBN up in two free public catalogues. Only the ISBN is sent. */
export async function lookUp(isbnText: string): Promise<Details | null> {
  const isbn = cleanIsbn(isbnText);
  if (!isbn) return null;
  const [open, google] = await Promise.all([
    get(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`),
    get(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`),
  ]);
  const o = open?.[`ISBN:${isbn}`], g = google?.items?.[0]?.volumeInfo;
  const title = [o?.title ?? g?.title, o?.title ? o?.subtitle : g?.subtitle].map((t) => text(t, 150)).filter(Boolean).join(": ");
  if (!title) return null;
  const names = (o?.authors ?? []).map((a: { name?: unknown }) => a?.name);
  return {
    title,
    author: text(list(names).join(", ") || list(g?.authors).join(", "), 200),
    publisher: text(o?.publishers?.[0]?.name ?? g?.publisher, 200),
    language: LANGUAGE[text(g?.language, 5)] ?? (/[\u0c00-\u0c7f]/.test(title) ? "te" : /[\u0900-\u097f]/.test(title) ? "hi" : "en"),
  };
}
