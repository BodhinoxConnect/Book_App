import sharp from "sharp";
import { FormError } from "./books";

/** Turns any uploaded picture into a small WebP and drops its metadata, including location. */
export async function toCover(file: FormDataEntryValue | null): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > 10 * 1024 * 1024) throw new FormError("The picture is larger than 10 MB.");
  try {
    const out = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 })
      .rotate().resize({ width: 600, height: 900, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    return new Uint8Array(out);
  } catch {
    throw new FormError("That file isn't a picture this app can read. Use JPG, PNG or WebP.");
  }
}
