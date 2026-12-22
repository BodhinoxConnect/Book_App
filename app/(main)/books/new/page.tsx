import { submitBook } from "@/app/actions";
import { BookForm } from "@/components/book-form";
import { requireUser } from "@/lib/auth";
import { categoryNames } from "@/lib/find-book";

export const metadata = { title: "Add book" };

export default async function NewPage() {
  await requireUser();
  return (
    <div className="max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold">Add book</h1>
      <BookForm action={submitBook.bind(null, null)} categories={await categoryNames()} submit="Add book" isNew />
    </div>
  );
}
