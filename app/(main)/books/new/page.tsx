import { submitBook } from "@/app/actions";
import { AppBar } from "@/components/app-bar";
import { Slide } from "@/components/motion";
import { BookForm } from "@/components/book-form";
import { requireUser } from "@/lib/auth";
import { categoryNames } from "@/lib/find-book";
import { canReadCovers } from "@/lib/read-cover";

export const metadata = { title: "Add book" };

export default async function NewPage() {
  await requireUser();
  return (
    <Slide><div className="mx-auto max-w-2xl">
      <AppBar title="Add book" back="/" />
      <BookForm action={submitBook.bind(null, null)} categories={await categoryNames()} submit="Add book" isNew reads={canReadCovers()} />
    </div></Slide>
  );
}
