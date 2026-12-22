// Cuts every cover in data/books.json out of its photo, straightens it and saves data/covers/<key>.webp.
// Usage: npm run crop-covers -- "C:\path\to\Images"
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

type Point = [number, number];
type Entry = { key: string; photo: string; corners: Point[] };

/** Finds the 8 numbers that map the flat output rectangle onto the four corners in the photo. */
function perspective(w: number, h: number, to: Point[]) {
  const from: Point[] = [[0, 0], [w, 0], [w, h], [0, h]];
  const m = from.flatMap(([x, y], i) => {
    const [u, v] = to[i];
    return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]];
  });
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const k = m[r][c] / m[c][c];
      for (let j = c; j < 9; j++) m[r][j] -= k * m[c][j];
    }
  }
  return m.map((row, i) => row[8] / row[i]);
}

async function main() {
  const folder = process.argv[2];
  if (!folder) throw new Error("Give the folder with the photos.");
  const all = JSON.parse(readFileSync("data/books.json", "utf8")) as { books: Entry[] };
  const books = all.books.filter((b) => b.photo);
  mkdirSync("data/covers", { recursive: true });
  const byPhoto = Map.groupBy(books, (b) => b.photo);
  for (const [photo, entries] of byPhoto) {
    const { data, info } = await sharp(path.join(folder, photo)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const { key, corners } of entries) {
      const side = (a: number, b: number) => Math.hypot(corners[a][0] - corners[b][0], corners[a][1] - corners[b][1]);
      const w = Math.round((side(0, 1) + side(3, 2)) / 2), h = Math.round((side(0, 3) + side(1, 2)) / 2);
      const [a, b, c, d, e, f, g, i] = perspective(w, h, corners);
      const out = Buffer.alloc(w * h * 3);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const z = g * x + i * y + 1;
        const u = Math.min(Math.max((a * x + b * y + c) / z, 0), info.width - 1.001);
        const v = Math.min(Math.max((d * x + e * y + f) / z, 0), info.height - 1.001);
        const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0;
        for (let k = 0; k < 3; k++) {
          const at = (y0 * info.width + x0) * 3 + k, below = at + info.width * 3;
          out[(y * w + x) * 3 + k] =
            (data[at] * (1 - fx) + data[at + 3] * fx) * (1 - fy) + (data[below] * (1 - fx) + data[below + 3] * fx) * fy;
        }
      }
      await sharp(out, { raw: { width: w, height: h, channels: 3 } })
        .resize({ width: 480 }).sharpen({ sigma: 0.7 }).webp({ quality: 80 }).toFile(`data/covers/${key}.webp`);
    }
  }
  console.log(`Saved ${books.length} covers from ${byPhoto.size} photos.`);
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; });
