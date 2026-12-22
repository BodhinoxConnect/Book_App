import Link from "next/link";
import { submitBook } from "@/app/actions";
import { BookForm } from "@/components/book-form";
import { categoryNames, findBook } from "@/lib/find-book";

export const metadata = { title: "Edit book" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const b = await findBook(params);
  const { title, titleEnglish, author, authorEnglish, language, category, publisher, volume, isbn, copies, needsReview, reviewNote } = b;
  return (
    <div className="max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold">Edit book</h1>
      <BookForm action={submitBook.bind(null, b.id)} categories={await categoryNames()} submit="Save changes"
        book={{ title, titleEnglish, author, authorEnglish, language, category, publisher, volume, isbn, copies, needsReview, reviewNote }} />
      <Link href={`/books/${b.id}`} className="inline-flex min-h-11 items-center underline">Cancel</Link>
    </div>
  );
}
