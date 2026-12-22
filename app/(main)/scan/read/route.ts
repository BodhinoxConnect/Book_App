import { categoryNames } from "@/lib/find-book";
import { withPicture } from "@/lib/picture";
import { canReadCovers, readCover } from "@/lib/read-cover";

/** Reads the title, author and other details from a cover photo, for the "add book" form. */
export const POST = (request: Request) => withPicture(request, async (picture) =>
  canReadCovers() ? readCover(picture, await categoryNames()) : { problem: "Cover reading isn't switched on." });
