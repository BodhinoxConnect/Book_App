import { currentUser } from "@/lib/auth";
import { LANGUAGES, STATUSES } from "@/lib/labels";
import { csv } from "@/lib/csv";
import { dayText, today } from "@/lib/dates";
import { db } from "@/lib/db";

export async function GET() {
  if (!(await currentUser())) return new Response("Sign in first.", { status: 401 });
  const books = await db.book.findMany({ orderBy: { id: "asc" }, include: { loans: { orderBy: { id: "asc" } } } });
  const rows = books.map((b) => [
    b.title, b.titleEnglish, b.author, b.authorEnglish, LANGUAGES[b.language] ?? b.language, b.category, b.publisher, b.volume, b.isbn,
    b.copies, STATUSES[b.status], b.rating ?? "", b.notes, b.needsReview ? "Yes" : "",
    b.loans.map((l) => `${l.borrower}: ${dayText(l.lentOn)} to ${l.returnedOn ? dayText(l.returnedOn) : `not returned${l.dueOn ? `, due ${dayText(l.dueOn)}` : ""}`}`).join("; "),
  ]);
  const head = ["Title", "Title in English letters", "Author", "Author in English letters", "Language", "Category", "Publisher", "Volume", "ISBN", "Copies", "Status", "Rating", "Notes", "Needs checking", "Lending"];
  return new Response(csv([head, ...rows]), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="books-${today()}.csv"`, "Cache-Control": "no-store" },
  });
}
