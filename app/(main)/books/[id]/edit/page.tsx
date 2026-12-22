import { submitBook } from "@/app/actions";
import { AppBar } from "@/components/app-bar";
import { Slide } from "@/components/motion";
import { BookForm } from "@/components/book-form";
import { categoryNames, findBook } from "@/lib/find-book";

export const metadata = { title: "Edit book" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const b = await findBook(params);
  const { title, titleEnglish, author, authorEnglish, language, category, publisher, volume, isbn, copies, needsReview, reviewNote } = b;
  return (
    <Slide><div className="mx-auto max-w-2xl">
      <AppBar title="Edit book" back={`/books/${b.id}`} />
      <BookForm action={submitBook.bind(null, b.id)} categories={await categoryNames()} submit="Save changes"
        cover={b.cover ? `/covers/${b.id}?v=${b.cover.updatedAt.getTime()}` : undefined}
        book={{ title, titleEnglish, author, authorEnglish, language, category, publisher, volume, isbn, copies, needsReview, reviewNote }} />
    </div></Slide>
  );
}
