import Link from "next/link";
import { signOut } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const [review, lent] = await Promise.all([
    db.book.count({ where: { needsReview: true } }),
    db.loan.count({ where: { returnedOn: null } }),
  ]);
  const item = "inline-flex min-h-11 items-center whitespace-nowrap px-2 font-medium hover:underline";
  return (
    <>
      <header className="border-b border-line bg-card">
        <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 px-2 py-1 sm:px-4">
          <Link href="/" className={`${item} text-lg font-bold`}>My books</Link>
          <Link href="/scan" className={item}>Scan book</Link>
          <Link href="/loans" className={item}>Lent out{lent ? ` (${lent})` : ""}</Link>
          <Link href="/review" className={item}>To check{review ? ` (${review})` : ""}</Link>
          <Link href="/books/new" className={item}>Add book</Link>
          <form action={signOut} className="sm:ml-auto"><button className={`${item} text-soft`}>Sign out</button></form>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </>
  );
}
