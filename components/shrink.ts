/** A JPEG of part of a picture, made small enough to send quickly. */
export function shrink(source: CanvasImageSource, x: number, y: number, w: number, h: number, longest: number) {
  const scale = Math.min(1, longest / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d")!.drawImage(source, x, y, w, h, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
}

/** A whole photo made smaller, or the photo itself when only the server can read it. */
export async function shrinkPhoto(photo: Blob, longest = 1800) {
  try {
    const bitmap = await createImageBitmap(photo);
    const small = await shrink(bitmap, 0, 0, bitmap.width, bitmap.height, longest);
    bitmap.close();
    return small ?? photo;
  } catch {
    return photo;
  }
}
