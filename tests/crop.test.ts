import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { findCorners } from "../lib/edges";
import { flatSize, flatten, type Point } from "../lib/warp";

const picture = (points: string, rest = "") => sharp(Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#6b5a48"/><polygon points="${points}" fill="#e9e2c8"/>${rest}</svg>`)).jpeg().toBuffer();

test("the corners of a tilted book are found", async () => {
  const corners = await findCorners(await picture("120,130 470,90 500,690 90,660"));
  const real: Point[] = [[120, 130], [470, 90], [500, 690], [90, 660]];
  assert.ok(corners);
  corners.forEach(([x, y], i) => assert.ok(Math.hypot(x * 600 - real[i][0], y * 800 - real[i][1]) < 12, `corner ${i}: ${x * 600}, ${y * 800}`));
});

test("a photo without a book gives no corners", async () => {
  assert.equal(await findCorners(await sharp({ create: { width: 600, height: 800, channels: 3, background: "#6b5a48" } }).jpeg().toBuffer()), null);
});

test("cropping straightens the picture and keeps it the right way round", () => {
  // A 100 by 100 photo with a different colour in each quarter of the tilted "book".
  const source = { width: 100, height: 100, data: new Uint8ClampedArray(40_000) };
  for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) source.data.set([x < 50 ? 0 : 200, y < 50 ? 0 : 200, 0, 255], (y * 100 + x) * 4);
  const corners: Point[] = [[20, 10], [80, 10], [80, 90], [20, 90]];
  const size = flatSize(corners, 1000), out = { ...size, data: new Uint8ClampedArray(size.width * size.height * 4) };
  assert.deepEqual(size, { width: 60, height: 80 });
  assert.ok(flatten(source, corners, out));
  const at = (x: number, y: number) => [...out.data.slice((y * size.width + x) * 4, (y * size.width + x) * 4 + 2)];
  assert.deepEqual([at(5, 5), at(55, 5), at(55, 75), at(5, 75)], [[0, 0], [200, 0], [200, 200], [0, 200]]);
});
