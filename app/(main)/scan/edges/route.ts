import { findCorners } from "@/lib/edges";
import { withPicture } from "@/lib/picture";

/** Finds the four corners of the book in a photo, for the crop screen. */
export const POST = (request: Request) => withPicture(request, async (picture) => ({ corners: await findCorners(picture) }));
