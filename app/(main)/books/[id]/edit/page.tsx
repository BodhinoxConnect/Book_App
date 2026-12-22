import Link from "next/link";
import { removeBook, submitBook } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { BookForm } from "@/components/book-form";
import { categoryNames, findBook } from "@/lib/find-book";

export const metadata = { title: "Edit book" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const b = await findBook(params);
  const { title, titleEnglish, author, authorEnglish, language, category, publisher, volume, copies, needsReview, reviewNote } = b;
  return (
    <div className="max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold">Edit book</h1>
      <BookForm action={submitBook.bind(null, b.id)} categories={await categoryNames()} submit="Save changes"
        book={{ title, titleEnglish, author, authorEnglish, language, category, publisher, volume, copies, needsReview, reviewNote }} />
      <Link href={`/books/${b.id}`} className="inline-flex min-h-11 items-center underline">Cancel</Link>
      <section className="mt-8 border-t border-line pt-6">
        <h2 className="mb-2 text-lg font-bold">Delete this book</h2>
        <p className="mb-3 text-soft">This also deletes its cover, notes and lending history. It can&apos;t be undone.</p>
        <ActionForm quiet action={removeBook.bind(null, b.id)} submit="Delete book" confirm={`Delete "${title}" with its notes and lending history? This can't be undone.`} />
      </section>
    </div>
  );
}
