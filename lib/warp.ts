/** x and y, either in pixels or as parts of the width and height. */
export type Point = [number, number];

/** The eight numbers that carry a flat rectangle of w by h onto these four corners. */
export function perspective(w: number, h: number, corners: Point[]) {
  const from: Point[] = [[0, 0], [w, 0], [w, h], [0, h]];
  const rows = from.flatMap(([x, y], i) => {
    const [u, v] = corners[i];
    return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]];
  });
  for (let c = 0; c < 8; c++) {
    const top = rows.slice(c).reduce((best, r, i) => (Math.abs(r[c]) > Math.abs(rows[best][c]) ? i + c : best), c);
    [rows[c], rows[top]] = [rows[top], rows[c]];
    if (Math.abs(rows[c][c]) < 1e-12) return null;
    for (let r = 0; r < 8; r++) if (r !== c) {
      const part = rows[r][c] / rows[c][c];
      for (let k = c; k < 9; k++) rows[r][k] -= part * rows[c][k];
    }
  }
  return rows.map((r, i) => r[8] / r[i]);
}

type Pixels = { data: Uint8ClampedArray; width: number; height: number };

/** The size of the straightened picture. */
export function flatSize(corners: Point[], longest: number) {
  const side = (a: number, b: number) => Math.hypot(corners[a][0] - corners[b][0], corners[a][1] - corners[b][1]);
  const w = Math.max(side(0, 1), side(3, 2)), h = Math.max(side(0, 3), side(1, 2));
  const scale = Math.min(1, longest / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

/** Fills `out` with the part of `source` between the corners, as if seen from straight above. */
export function flatten(source: Pixels, corners: Point[], out: Pixels) {
  const m = perspective(out.width, out.height, corners);
  if (!m) return false;
  const { data, width, height } = source;
  for (let y = 0, o = 0; y < out.height; y++) for (let x = 0; x < out.width; x++, o += 4) {
    const d = m[6] * (x + 0.5) + m[7] * (y + 0.5) + 1;
    const u = Math.min(width - 1.001, Math.max(0, (m[0] * (x + 0.5) + m[1] * (y + 0.5) + m[2]) / d - 0.5));
    const v = Math.min(height - 1.001, Math.max(0, (m[3] * (x + 0.5) + m[4] * (y + 0.5) + m[5]) / d - 0.5));
    const left = u | 0, top = v | 0, a = u - left, b = v - top, i = (top * width + left) * 4, j = i + width * 4;
    for (let c = 0; c < 3; c++)
      out.data[o + c] = (data[i + c] * (1 - a) + data[i + 4 + c] * a) * (1 - b) + (data[j + c] * (1 - a) + data[j + 4 + c] * a) * b;
    out.data[o + 3] = 255;
  }
  return true;
}
