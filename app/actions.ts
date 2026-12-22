"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, requireUser, startSession } from "@/lib/auth";
import { FormError, isStatus, lendBook, parseBook, saveBook } from "@/lib/books";
import { toCover } from "@/lib/cover";
import { parseDay, today } from "@/lib/dates";
import { db } from "@/lib/db";
import { checkLogin } from "@/lib/login";
import type { FormResult } from "@/components/action-form";

const problem = (error: unknown): FormResult => {
  if (error instanceof FormError) return { error: error.message };
  throw error;
};
// Arguments bound in the page still come from the browser, so check them here.
const validId = (id: unknown) => {
  if (typeof id !== "number" || !Number.isInteger(id) || id < 1 || id > 2147483647) throw new FormError("Unknown book.");
  return id;
};

export async function signIn(form: FormData): Promise<FormResult> {
  const from = await headers();
  const ip = from.get("x-real-ip") ?? from.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";
  const result = await checkLogin(String(form.get("email") ?? ""), String(form.get("password") ?? ""), ip.slice(0, 100));
  if (result.error !== undefined) return { error: result.error };
  await startSession(result.userId);
  redirect("/");
}

export async function signOut() {
  await endSession();
  redirect("/login");
}

export async function submitBook(id: number | null, form: FormData): Promise<FormResult> {
  await requireUser();
  let saved: number;
  try {
    saved = await saveBook(id === null ? null : validId(id), parseBook(form), await toCover(form.get("cover")));
  } catch (error) {
    return problem(error);
  }
  revalidatePath("/", "layout");
  redirect(`/books/${saved}`);
}

export async function removeBook(id: number): Promise<FormResult> {
  await requireUser();
  await db.book.deleteMany({ where: { id: validId(id) } });
  revalidatePath("/", "layout");
  redirect("/");
}

/** Opens a random unread book that is at home. */
export async function pickNext() {
  await requireUser();
  const unread = await db.book.findMany({ where: { status: "TO_READ", loans: { none: { returnedOn: null } } }, select: { id: true } });
  redirect(unread.length ? `/books/${unread[Math.floor(Math.random() * unread.length)].id}` : "/");
}

export async function markChecked(id: number): Promise<FormResult> {
  await requireUser();
  await db.book.updateMany({ where: { id: validId(id) }, data: { needsReview: false, reviewNote: "" } });
  revalidatePath("/", "layout");
  return {};
}

export async function saveReading(id: number, form: FormData): Promise<FormResult> {
  await requireUser();
  const status = String(form.get("status"));
  const rating = Number(form.get("rating") || 0);
  if (!isStatus(status) || !Number.isInteger(rating) || rating < 0 || rating > 5) return { error: "Choose a status and a rating from 1 to 5." };
  const notes = String(form.get("notes") ?? "").slice(0, 20_000);
  const { count } = await db.book.updateMany({ where: { id: validId(id) }, data: { status, rating: rating || null, notes } });
  if (!count) return { error: "This book no longer exists." };
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}

export async function lend(id: number, form: FormData): Promise<FormResult> {
  await requireUser();
  const lentOn = parseDay(String(form.get("lentOn") || today()));
  const due = String(form.get("dueOn") ?? "");
  const dueOn = due ? parseDay(due) : null;
  if (!lentOn || (due && !dueOn)) return { error: "Enter a valid date." };
  try {
    await lendBook(validId(id), String(form.get("borrower") ?? ""), lentOn, dueOn);
  } catch (error) {
    return problem(error);
  }
  revalidatePath("/", "layout");
}

export async function returnLoan(loanId: number): Promise<FormResult> {
  await requireUser();
  await db.loan.updateMany({ where: { id: validId(loanId), returnedOn: null }, data: { returnedOn: parseDay(today()) } });
  revalidatePath("/", "layout");
  return {};
}
