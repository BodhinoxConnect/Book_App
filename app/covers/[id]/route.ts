import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) return new Response("Sign in first.", { status: 401 });
  const { id } = await params;
  const cover = /^\d{1,9}$/.test(id) ? await db.cover.findUnique({ where: { bookId: Number(id) } }) : null;
  if (!cover) return new Response("No cover.", { status: 404 });
  // The address changes with every new picture, so the browser may keep this one.
  return new Response(cover.data, { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=2592000, immutable" } });
}
