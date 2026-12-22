import { readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { cleanIsbn } from "./isbn";

let ready: Promise<typeof import("zxing-wasm/reader")> | undefined;
const load = () => (ready ??= import("zxing-wasm/reader").then((zxing) => {
  // By default the library downloads this file from another website; use our own copy.
  const file = readFileSync(path.join(process.cwd(), "node_modules/zxing-wasm/dist/reader/zxing_reader.wasm"));
  zxing.prepareZXingModule({ overrides: { wasmBinary: file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer } });
  return zxing;
}));

/** The ISBN in a photo of a book's barcode, or null. */
export async function readIsbn(photo: Uint8Array) {
  const zxing = await load();
  const { data, info } = await sharp(photo, { limitInputPixels: 60_000_000 }).rotate()
    .resize(1280, 1280, { fit: "inside", withoutEnlargement: true }).flatten().toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const image = { data: new Uint8ClampedArray(data), width: info.width, height: info.height, colorSpace: "srgb" } as ImageData;
  for (const found of await zxing.readBarcodes(image, { formats: ["EAN-13"], tryHarder: true, maxNumberOfSymbols: 4 })) {
    const isbn = cleanIsbn(found.text);
    if (isbn) return isbn;
  }
  return null;
}
