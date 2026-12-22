// Finds the outline of a book in a photo. Runs on our own server, nothing is sent out.
import sharp from "sharp";
import { engineReady, inTurn, type Cv } from "./match";
import type { Point } from "./warp";

const SIZE = 480;
const SMALLEST = 0.18; // a book fills at least this part of the photo

const CLEAR = 0.8; // how much of the outline must lie on visible edges

const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Corners in reading order: top left, top right, bottom right, bottom left. */
function inOrder(points: Point[]) {
  const x = points.reduce((s, p) => s + p[0], 0) / 4, y = points.reduce((s, p) => s + p[1], 0) / 4;
  const round = [...points].sort((a, b) => Math.atan2(a[1] - y, a[0] - x) - Math.atan2(b[1] - y, b[0] - x));
  const first = round.reduce((best, p, i) => (p[0] + p[1] < round[best][0] + round[best][1] ? i : best), 0);
  return [0, 1, 2, 3].map((i) => round[(first + i) % 4]);
}

function search(cv: Cv, planes: Uint8Array[], w: number, h: number) {
  let best: { points: Point[]; score: number } | null = null;
  const image = new cv.Mat(h, w, cv.CV_8UC1), soft = new cv.Mat(), lines = new cv.Mat(), thick = new cv.Mat();
  const brush = cv.Mat.ones(3, 3, cv.CV_8U);
  const judge = (points: Point[], area: number) => {
    const p = inOrder(points), sides = p.map((q, i) => apart(q, p[(i + 1) % 4]));
    const long = Math.max(sides[1], sides[3]), wide = Math.max(sides[0], sides[2]);
    const shape = Math.max(long, wide) / Math.min(long, wide);
    if (shape > 2.2 || Math.min(sides[0], sides[2]) < wide * 0.6 || Math.min(sides[1], sides[3]) < long * 0.6) return;
    // The photo's own border isn't an edge of the book.
    let on = 0, all = 0;
    p.forEach((a, i) => {
      const b = p[(i + 1) % 4], steps = Math.ceil(sides[i] / 3);
      for (let s = 0; s <= steps; s++) {
        const x = Math.round(a[0] + ((b[0] - a[0]) * s) / steps), y = Math.round(a[1] + ((b[1] - a[1]) * s) / steps);
        all++;
        if (x > 2 && y > 2 && x < w - 3 && y < h - 3 && thick.data[y * w + x]) on++;
      }
    });
    const clear = on / all, score = clear * Math.sqrt(area / (w * h));
    if (clear >= CLEAR && (!best || score > best.score)) best = { points: p, score };
  };
  try {
    for (const plane of planes) for (const strict of [25, 60, 110]) {
      image.data.set(plane);
      cv.GaussianBlur(image, soft, new cv.Size(5, 5), 0);
      cv.Canny(soft, lines, strict, strict * 2.5);
      if (strict < 110) {
        // Straight lines also find a book whose outline is broken, by joining two upright and two level ones.
        cv.dilate(lines, thick, brush, new cv.Point(-1, -1), 1);
        const found = new cv.Mat();
        cv.HoughLines(lines, found, 1, Math.PI / 180, Math.round(Math.min(w, h) * 0.2));
        const sets: [number, number][][] = [[], []]; // upright, level
        for (let i = 0; i < found.rows; i++) {
          let [far, turn] = [found.data32F[i * 2], found.data32F[i * 2 + 1]];
          if (turn > Math.PI * 0.75) { turn -= Math.PI; far = -far; }
          const set = sets[turn < Math.PI / 4 ? 0 : 1];
          if (set.length < 14 && !set.some(([f, t]) => Math.abs(f - far) < 9 && Math.abs(t - turn) < 0.09)) set.push([far, turn]);
        }
        found.delete();
        const cross = ([f1, t1]: [number, number], [f2, t2]: [number, number]): Point => {
          const d = Math.cos(t1) * Math.sin(t2) - Math.sin(t1) * Math.cos(t2);
          return [(f1 * Math.sin(t2) - f2 * Math.sin(t1)) / d, (f2 * Math.cos(t1) - f1 * Math.cos(t2)) / d];
        };
        const [up, level] = sets;
        for (let a = 0; a < up.length; a++) for (let b = a + 1; b < up.length; b++)
          for (let c = 0; c < level.length; c++) for (let d = c + 1; d < level.length; d++) {
            const q = [cross(up[a], level[c]), cross(up[b], level[c]), cross(up[b], level[d]), cross(up[a], level[d])];
            if (q.some(([x, y]) => x < -4 || y < -4 || x > w + 4 || y > h + 4)) continue;
            const area = Math.abs(q.reduce((sum, m, i) => { const n = q[(i + 1) % 4]; return sum + m[0] * n[1] - n[0] * m[1]; }, 0)) / 2;
            if (area > w * h * SMALLEST) judge(q, area);
          }
      }
      for (const gaps of [1, 3]) {
      cv.dilate(lines, thick, brush, new cv.Point(-1, -1), gaps);
      const found = new cv.MatVector(), tree = new cv.Mat();
      cv.findContours(thick, found, tree, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
      for (let i = 0; i < found.size(); i++) {
        const line = found.get(i), hull = new cv.Mat(), few = new cv.Mat();
        cv.convexHull(line, hull);
        const area = cv.contourArea(hull);
        if (area > w * h * SMALLEST) for (const loose of [0.02, 0.035, 0.05, 0.07]) {
          cv.approxPolyDP(hull, few, loose * cv.arcLength(hull, true), true);
          if (few.rows < 4) break;
          if (few.rows === 4) { judge([0, 1, 2, 3].map((k) => [few.data32S[k * 2], few.data32S[k * 2 + 1]]), area); break; }
        }
        for (const used of [line, hull, few]) used.delete();
      }
      found.delete(); tree.delete();
      }
    }
  } finally {
    for (const used of [image, soft, lines, thick, brush]) used.delete();
  }
  return best as { points: Point[]; score: number } | null;
}

/** The book's corners as parts of the photo's width and height, or null when no clear outline is visible. */
export async function findCorners(photo: Uint8Array): Promise<Point[] | null> {
  const { data, info } = await sharp(photo, { limitInputPixels: 60_000_000 }).rotate().resize(SIZE, SIZE, { fit: "inside" })
    .flatten().toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels } = info;
  // Each colour on its own: a red book on a brown table can be invisible in grey.
  const planes = Array.from({ length: channels }, (_, c) => Uint8Array.from({ length: w * h }, (_, i) => data[i * channels + c]));
  // Also how far each spot is from the colours around the photo's border, where the table usually is.
  const border: number[][] = [];
  for (let k = 0; k < 48; k++) {
    const t = k / 48 * 4, side = Math.floor(t), f = t - side;
    const x = Math.round((side === 0 ? f : side === 1 ? 1 : side === 2 ? 1 - f : 0) * (w - 7)) + 3, y = Math.round((side === 0 ? 0 : side === 1 ? f : side === 2 ? 1 : 1 - f) * (h - 7)) + 3;
    border.push([0, 1, 2].map((c) => data[(y * w + x) * channels + c]));
  }
  planes.push(Uint8Array.from({ length: w * h }, (_, i) => {
    const near = border.map((b) => Math.hypot(b[0] - data[i * channels], b[1] - data[i * channels + 1], b[2] - data[i * channels + 2])).sort((a, b) => a - b);
    return Math.min(255, near[2] * 2);
  }));
  const best = await inTurn(async () => search(await engineReady(), planes, w, h));
  return best && best.points.map(([x, y]) => [x / w, y / h]);
}
