"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LANGUAGES } from "@/lib/labels";
import type { CoverField as Name, CoverText } from "@/lib/read-cover";
import { ActionForm, type FormResult } from "./action-form";
import { CoverField } from "./cover-field";
import { Icon } from "./icon";
import { shrinkPhoto } from "./shrink";
import { SimilarBooks } from "./similar-books";

type Values = Partial<{
  title: string; titleEnglish: string; author: string; authorEnglish: string; language: string; category: string;
  publisher: string; volume: string; isbn: string; copies: number; needsReview: boolean; reviewNote: string;
}>;
type Hints = Partial<Record<Name, string>>;
type Reading = { step: "reading" | "done" | "failed"; text: string };

const NAMES: Name[] = ["title", "titleEnglish", "author", "authorEnglish", "language", "category", "publisher", "volume", "isbn"];
const MAIN: Name[] = ["title", "titleEnglish", "author", "authorEnglish", "category"]; // worth asking for when the cover doesn't show them

function Field({ name, label, value, hint, ...rest }: { name: string; label: string; value?: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="field" name={name} defaultValue={value} data-hint={hint ? "" : undefined} {...rest} />
      {hint && <span className="mt-1 block px-1 text-sm font-medium text-warn">{hint}</span>}
    </label>
  );
}

export function BookForm({ action, book = {}, categories, submit, isNew, cover, photo, reads }: {
  action: (form: FormData) => Promise<FormResult>; book?: Values; categories: string[]; submit: string;
  isNew?: boolean; cover?: string; photo?: Blob; reads?: boolean;
}) {
  const here = useRef<HTMLDivElement>(null);
  const filled = useRef<Partial<Record<Name, string>>>({}); // what the app put in, so it never replaces what a person typed
  const running = useRef<AbortController>(undefined);
  const last = useRef<Blob>(undefined);
  const [reading, setReading] = useState<Reading>();
  const [hints, setHints] = useState<Hints>({});
  const languageGiven = Boolean(book.language);

  /** Reads the cover and fills in the boxes that are still empty. */
  const read = useCallback(async (picture: Blob) => {
    running.current?.abort();
    const mine = (running.current = new AbortController());
    last.current = picture;
    setHints({});
    setReading({ step: "reading", text: "Reading the cover…" });
    let answer: CoverText | { problem: string } | { error: string };
    try {
      const body = await shrinkPhoto(picture);
      const r = await fetch("/scan/read", { method: "POST", body, headers: { "Content-Type": "application/octet-stream" }, signal: mine.signal });
      answer = await r.json();
    } catch {
      answer = { problem: "The cover couldn't be read. Check your connection." };
    }
    const form = here.current?.closest("form");
    if (mine.signal.aborted || !form) return;
    if ("problem" in answer || "error" in answer)
      return setReading({ step: "failed", text: `${"problem" in answer ? answer.problem : answer.error} You can type the details.` });

    const next: Hints = {};
    let count = 0;
    for (const name of NAMES) {
      const box = form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement;
      const free = name === "language" ? !languageGiven && (filled.current.language ?? "te") === box.value && !box.dataset.typed : !box.value || (box.value === filled.current[name] && !box.dataset.typed);
      if (free) {
        box.value = answer[name] || (name === "language" ? box.value : "");
        filled.current[name] = box.value;
        if (answer[name]) {
          count++;
          if (answer.unsure.includes(name)) next[name] = "Hard to read. Please check.";
        }
        box.dispatchEvent(new Event("input", { bubbles: true })); // starts the "you may already have this" check
      }
      if (!box.value && MAIN.includes(name)) next[name] = "Couldn't find this on the cover. Fill it in if you know it.";
    }
    if (["publisher", "volume", "isbn"].some((n) => (form.elements.namedItem(n) as HTMLInputElement).value)) form.querySelector("details")!.open = true;
    setHints(next);
    setReading(count
      ? { step: "done", text: "Filled in from the cover." }
      : { step: "failed", text: "Nothing could be read from this photo. You can type the details." });
  }, [languageGiven]);

  useEffect(() => {
    const timer = photo && reads ? setTimeout(() => void read(photo), 0) : undefined;
    return () => { clearTimeout(timer); running.current?.abort(); };
  }, [photo, reads, read]);

  /** A person's own typing wins over the cover, and answers the hint. */
  const typed = (event: React.FormEvent) => {
    const box = event.target as HTMLInputElement;
    if (!event.isTrusted || !box.name) return;
    box.dataset.typed = "yes";
    setHints(({ [box.name as Name]: gone, ...rest }) => (gone ? rest : { ...rest }));
  };
  const left = Object.keys(hints).length;
  const box = (name: Name) => ({ name, value: book[name], hint: hints[name] });

  return (
    <ActionForm className="card" look="btn w-full sm:w-auto" action={action} submit={submit}>
      <div ref={here} onInput={typed} className="mb-5 grid gap-4 sm:grid-cols-2">
        <CoverField current={cover} photo={photo} onPhoto={reads ? (picture) => void read(picture) : undefined} />
        <div role="status" className={reading ? `flex min-h-12 items-center gap-3 rounded-2xl px-4 py-2.5 font-medium sm:col-span-2 ${reading.step === "reading" ? "reading-cover bg-fill" : reading.step === "done" && !left ? "bg-fill" : "bg-warn-bg text-warn"}` : "sr-only"}>
          {reading && <><Icon name="wand" size={22} /><span className="min-w-0 flex-1">{reading.text}{reading.step === "done" && (left ? ` ${left} ${left === 1 ? "box needs" : "boxes need"} you.` : " Check it, then save.")}</span></>}
          {reading?.step === "failed" && <button type="button" className="press min-h-12 shrink-0 rounded-full px-3 font-semibold" onClick={() => { if (last.current) void read(last.current); }}>Try again</button>}
        </div>
        {isNew && <SimilarBooks />}
        <Field {...box("title")} label="Title as printed" required maxLength={300} />
        <Field {...box("titleEnglish")} label="Title in English letters" maxLength={300} />
        <Field {...box("author")} label="Author as printed" maxLength={200} />
        <Field {...box("authorEnglish")} label="Author in English letters" maxLength={200} />
        <label className="block">
          <span className="label">Language</span>
          <select className="field" name="language" defaultValue={book.language ?? "te"}>
            {Object.entries(LANGUAGES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          {hints.language && <span className="mt-1 block px-1 text-sm font-medium text-warn">{hints.language}</span>}
        </label>
        <Field {...box("category")} label="Category" list="categories" maxLength={80} />
        <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        <Field name="copies" label="Copies you own" value={String(book.copies ?? 1)} type="number" min={1} max={999} required />
        <details open={Boolean(book.publisher || book.volume || book.isbn)} className="group border-t border-line sm:col-span-2">
          <summary className="flex min-h-14 list-none items-center justify-between px-1 font-semibold [&::-webkit-details-marker]:hidden">
            More details<span className="text-soft transition-transform -rotate-90 group-open:rotate-90"><Icon name="back" size={20} /></span>
          </summary>
          <div className="grid gap-4 pb-4 sm:grid-cols-2">
            <Field {...box("publisher")} label="Publisher" maxLength={200} />
            <Field {...box("volume")} label="Volume or part" maxLength={40} />
            <Field {...box("isbn")} label="ISBN (number under the barcode)" maxLength={40} inputMode="text" />
          </div>
        </details>
        <label className="flex min-h-12 items-center gap-4 border-t border-line px-1 pt-4 sm:col-span-2">
          <span className="min-w-0 flex-1">Still needs checking{book.reviewNote ? `: ${book.reviewNote}` : ""}</span>
          <input type="checkbox" name="needsReview" defaultChecked={book.needsReview} className="switch" />
        </label>
      </div>
    </ActionForm>
  );
}
