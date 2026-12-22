import { LANGUAGES } from "@/lib/labels";
import { ActionForm, type FormResult } from "./action-form";
import { Icon } from "./icon";
import { SimilarBooks } from "./similar-books";

type Values = Partial<{
  title: string; titleEnglish: string; author: string; authorEnglish: string; language: string; category: string;
  publisher: string; volume: string; isbn: string; copies: number; needsReview: boolean; reviewNote: string;
}>;

function Field({ name, label, value, ...rest }: { name: string; label: string; value?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="field" name={name} defaultValue={value} {...rest} />
    </label>
  );
}

export function BookForm({ action, book = {}, categories, submit, isNew, hasPhoto }: {
  action: (form: FormData) => Promise<FormResult>; book?: Values; categories: string[]; submit: string;
  isNew?: boolean; hasPhoto?: boolean;
}) {
  return (
    <ActionForm className="card" look="btn w-full sm:w-auto" action={action} submit={submit}>
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        {isNew && <SimilarBooks />}
        <Field name="title" label="Title as printed" value={book.title} required maxLength={300} />
        <Field name="titleEnglish" label="Title in English letters" value={book.titleEnglish} maxLength={300} />
        <Field name="author" label="Author as printed" value={book.author} maxLength={200} />
        <Field name="authorEnglish" label="Author in English letters" value={book.authorEnglish} maxLength={200} />
        <label className="block">
          <span className="label">Language</span>
          <select className="field" name="language" defaultValue={book.language ?? "te"}>
            {Object.entries(LANGUAGES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <Field name="category" label="Category" value={book.category} list="categories" maxLength={80} />
        <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        <Field name="copies" label="Copies you own" value={String(book.copies ?? 1)} type="number" min={1} max={999} required />
        <Field name="cover" label={hasPhoto ? "Cover picture (your photo is used unless you choose another)" : isNew ? "Cover picture" : "Cover picture (replaces the current one)"} type="file" accept="image/jpeg,image/png,image/webp" />
        <details open={Boolean(book.publisher || book.volume || book.isbn)} className="group border-t border-line sm:col-span-2">
          <summary className="flex min-h-14 list-none items-center justify-between px-1 font-semibold [&::-webkit-details-marker]:hidden">
            More details<span className="text-soft transition-transform -rotate-90 group-open:rotate-90"><Icon name="back" size={20} /></span>
          </summary>
          <div className="grid gap-4 pb-4 sm:grid-cols-2">
            <Field name="publisher" label="Publisher" value={book.publisher} maxLength={200} />
            <Field name="volume" label="Volume or part" value={book.volume} maxLength={40} />
            <Field name="isbn" label="ISBN (number under the barcode)" value={book.isbn} maxLength={40} inputMode="text" />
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
