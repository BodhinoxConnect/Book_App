import { currentUser } from "./auth";

const MOST = 12 * 1024 * 1024;

/** Reads one picture sent by a signed-in owner, passes it on, and explains what went wrong. The picture isn't kept. */
export async function withPicture<T>(request: Request, job: (picture: Uint8Array) => Promise<T>) {
  if (!(await currentUser())) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (Number(request.headers.get("content-length") ?? 0) > MOST) return Response.json({ error: "The picture is larger than 12 MB." }, { status: 413 });
  const picture = new Uint8Array(await request.arrayBuffer());
  if (!picture.length || picture.length > MOST) return Response.json({ error: "Send one picture, up to 12 MB." }, { status: 400 });
  try {
    return Response.json(await job(picture), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const unreadable = error instanceof Error && /unsupported image|Input buffer|corrupt|pixel limit/i.test(error.message);
    if (!unreadable) console.error("picture check failed", error);
    return Response.json({ error: unreadable ? "That file isn't a picture this app can read. Use JPG, PNG or WebP." : "The check failed. Please try again." }, { status: unreadable ? 400 : 500 });
  }
}
