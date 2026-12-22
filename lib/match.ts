// Recognises a book by comparing a photo with the stored covers. Runs on our own server, nothing is sent out.
import { createRequire } from "node:module";
import path from "node:path";
import type * as OpenCv from "@techstark/opencv-js";
import sharp from "sharp";
import { db } from "./db";

export type Cv = typeof OpenCv;
type Features = { points: number[]; marks: OpenCv.Mat };
type Entry = Features & { version: number };

// Measured on the owner's photos: the same book usually scored 21 to 121. Books that weren't in the
// collection mostly scored under 12, but one from a series with a shared cover design reached 33, and
// some series go higher. So the page always lets the owner say that it's a different book.
export const SURE = 35;
export const MAYBE = 12;
const FEWEST_POINTS = 60;

let engine: Promise<Cv> | undefined;
async function loadEngine(): Promise<Cv> {
  // This package exports a promise, which Next.js's own import wrapper breaks, so Node loads it directly.
  const load = createRequire(path.join(process.cwd(), "package.json"));
  const cv = await load("@techstark/opencv-js") as Cv & { onRuntimeInitialized?: () => void };
  if (!cv.Mat) await new Promise<void>((done) => { cv.onRuntimeInitialized = done; });
  return cv;
}

async function read(cv: Cv, picture: Uint8Array, size: number, most: number): Promise<Features> {
  const { data, info } = await sharp(picture, { limitInputPixels: 60_000_000 }).rotate()
    .resize(size, size, { fit: "inside", withoutEnlargement: true }).flatten().greyscale().raw().toBuffer({ resolveWithObject: true });
  const image = new cv.Mat(info.height, info.width, cv.CV_8UC1), none = new cv.Mat(), marks = new cv.Mat();
  const finder = new cv.ORB(most), found = new cv.KeyPointVector();
  try {
    image.data.set(data);
    finder.detectAndCompute(image, none, found, marks);
    const points: number[] = [];
    for (let i = 0; i < found.size(); i++) { const { pt } = found.get(i); points.push(pt.x, pt.y); }
    return { points, marks };
  } finally {
    for (const used of [image, none, finder, found]) used.delete();
  }
}

/** How many details of the cover appear in the photo in the same arrangement. */
function score(cv: Cv, cover: Features, photo: Features) {
  if (cover.marks.rows < 8 || photo.marks.rows < 8) return 0;
  const matcher = new cv.BFMatcher(cv.NORM_HAMMING, false), pairs = new cv.DMatchVectorVector();
  const from: number[] = [], to: number[] = [];
  matcher.knnMatch(cover.marks, photo.marks, pairs, 2);
  for (let i = 0; i < pairs.size(); i++) {
    const pair = pairs.get(i);
    if (pair.size() === 2) {
      const best = pair.get(0);
      if (best.distance < 0.78 * pair.get(1).distance) {
        from.push(cover.points[best.queryIdx * 2], cover.points[best.queryIdx * 2 + 1]);
        to.push(photo.points[best.trainIdx * 2], photo.points[best.trainIdx * 2 + 1]);
      }
    }
    pair.delete();
  }
  matcher.delete(); pairs.delete();
  if (from.length < 16) return 0;
  const a = cv.matFromArray(from.length / 2, 1, cv.CV_32FC2, from), b = cv.matFromArray(to.length / 2, 1, cv.CV_32FC2, to);
  const agree = new cv.Mat(), h = cv.findHomography(a, b, cv.RANSAC, 5, agree);
  let count = 0;
  if (h.rows === 3) {
    const turn = h.data64F[0] * h.data64F[4] - h.data64F[1] * h.data64F[3];
    // Refuse impossible views, such as a mirrored or almost vanished cover.
    if (turn > 0.02 && turn < 20) for (let i = 0; i < agree.rows; i++) count += agree.data[i];
  }
  for (const used of [a, b, agree, h]) used.delete();
  return count;
}

const index = new Map<number, Entry>();
let queue: Promise<unknown> = Promise.resolve();
/** One job at a time, so two scans never change the index together. */
export const inTurn = <T,>(job: () => Promise<T>): Promise<T> => {
  const next = queue.then(job, job);
  queue = next.catch(() => undefined);
  return next;
};

async function refresh(cv: Cv) {
  const covers = await db.cover.findMany({ select: { bookId: true, updatedAt: true } });
  const current = new Map(covers.map((c) => [c.bookId, c.updatedAt.getTime()]));
  for (const [id, entry] of index) if (current.get(id) !== entry.version) { entry.marks.delete(); index.delete(id); }
  const missing = covers.filter((c) => !index.has(c.bookId)).map((c) => c.bookId);
  for (let i = 0; i < missing.length; i += 20) {
    for (const c of await db.cover.findMany({ where: { bookId: { in: missing.slice(i, i + 20) } } })) {
      try {
        index.set(c.bookId, { version: c.updatedAt.getTime(), ...await read(cv, c.data, 480, 300) });
      } catch { /* A damaged picture can't be compared; the title check still works for that book. */ }
    }
  }
}

export const engineReady = () => (engine ??= loadEngine().catch((e) => { engine = undefined; throw e; }));

/** Prepares the covers, so the first scan doesn't have to wait. */
export const warmUp = () => inTurn(async () => refresh(await engineReady()));

/** The books that look like the photo, best first. "unclear" means the photo shows too little detail. */
export function matchCover(photo: Uint8Array, careful: boolean) {
  return inTurn(async () => {
    const cv = await engineReady();
    await refresh(cv);
    const look = async (size: number, most: number) => {
      const seen = await read(cv, photo, size, most);
      const hits = seen.points.length / 2 < FEWEST_POINTS ? null
        : [...index].map(([id, cover]) => ({ id, score: score(cv, cover, seen) })).filter((h) => h.score >= MAYBE).sort((a, b) => b.score - a.score);
      seen.marks.delete();
      return hits;
    };
    let hits = await look(640, 800);
    // A full photo may show the book small, so look again in more detail.
    if (careful && hits && (hits[0]?.score ?? 0) < SURE) {
      const closer = await look(1280, 1800);
      if (closer && (closer[0]?.score ?? 0) > (hits[0]?.score ?? 0)) hits = closer;
    }
    return hits ?? ("unclear" as const);
  });
}
