import { LANGUAGES } from "@/lib/books";
import { ActionForm, type FormResult } from "./action-form";

type Values = Partial<{
  title: string; titleEnglish: string; author: string; authorEnglish: string; language: string; category: string;
  publisher: string; volume: string; copies: number; needsReview: boolean; reviewNote: string;
}>;

function Field({ name, label, value, ...rest }: { name: string; label: string; value?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className="field" name={name} defaultValue={value} {...rest} />
    </label>
  );
}

export function BookForm({ action, book = {}, categories, submit }: {
  action: (form: FormData) => Promise<FormResult>; book?: Values; categories: string[]; submit: string;
}) {
  return (
    <ActionForm action={action} submit={submit}>
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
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
        <Field name="publisher" label="Publisher" value={book.publisher} maxLength={200} />
        <Field name="volume" label="Volume or part" value={book.volume} maxLength={40} />
        <Field name="copies" label="Copies you own" value={String(book.copies ?? 1)} type="number" min={1} max={999} required />
        <Field name="cover" label="Cover picture (replaces the current one)" type="file" accept="image/jpeg,image/png,image/webp" />
        <label className="flex min-h-11 items-center gap-3 sm:col-span-2">
          <input type="checkbox" name="needsReview" defaultChecked={book.needsReview} className="size-5" />
          <span>Still needs checking{book.reviewNote ? `: ${book.reviewNote}` : ""}</span>
        </label>
      </div>
    </ActionForm>
  );
}
