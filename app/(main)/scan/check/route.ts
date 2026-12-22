import { withPicture } from "@/lib/picture";
import { scan } from "@/lib/scan";

/** Checks one camera picture against the collection. */
export const POST = (request: Request) =>
  withPicture(request, (picture) => scan(picture, new URL(request.url).searchParams.has("live")));
