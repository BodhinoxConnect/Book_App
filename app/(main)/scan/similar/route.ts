import { currentUser } from "@/lib/auth";
import { cards } from "@/lib/scan";
import { similarBooks } from "@/lib/similar";

/** Books with a title like ?title=, to warn before the same book is added twice. */
export async function GET(request: Request) {
  if (!(await currentUser())) return Response.json({ error: "Sign in first." }, { status: 401 });
  const title = new URL(request.url).searchParams.get("title") ?? "";
  return Response.json(await cards(await similarBooks(title, 3, 0.65)), { headers: { "Cache-Control": "no-store" } });
}
