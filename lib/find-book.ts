import { notFound } from "next/navigation";
import { requireUser } from "./auth";
import { db } from "./db";

/** The book from the address, or the "not found" page. Checks the sign-in too. */
export async function findBook(params: Promise<{ id: string }>) {
  await requireUser();
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const book = await db.book.findUnique({
    where: { id: Number(id) },
    include: { cover: { select: { updatedAt: true } }, loans: { orderBy: [{ lentOn: "desc" }, { id: "desc" }] } },
  });
  return book ?? notFound();
}

export async function categoryNames() {
  const rows = await db.book.findMany({ where: { category: { not: "" } }, distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } });
  return rows.map((r) => r.category);
}
