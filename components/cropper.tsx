"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { flatSize, flatten, type Point } from "@/lib/warp";
import { Icon } from "./icon";

const WORK = 1600; // longest side of the photo while cropping
const NAMES = ["Top left", "Top right", "Bottom right", "Bottom left"];
const WHOLE: Point[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
const START: Point[] = [[0.08, 0.06], [0.92, 0.06], [0.92, 0.94], [0.08, 0.94]];
const keep = (n: number) => Math.min(1, Math.max(0, n));

/** Corners must go round without crossing, or the picture would fold over itself. */
const sound = (c: Point[]) => c.every((p, i) => {
  const q = c[(i + 1) % 4], r = c[(i + 2) % 4];
  return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) > 0.004;
});

function board(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  return canvas;
}
const jpeg = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));

function Tool({ icon, text, ...rest }: { icon: Parameters<typeof Icon>[0]["name"]; text: string; disabled: boolean; onClick: () => void }) {
  return <button type="button" className="press flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-xs font-semibold text-white/80 disabled:opacity-40" {...rest}><Icon name={icon} />{text}</button>;
}

/** Full-screen crop: finds the book's corners, lets the owner drag them, and straightens the picture. */
export function Cropper({ photo, onDone, onCancel }: { photo: Blob; onDone: (picture: Blob) => void; onCancel: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLCanvasElement>(null), loupe = useRef<HTMLCanvasElement>(null);
  const source = useRef<HTMLCanvasElement>(undefined);
  const [size, setSize] = useState<{ w: number; h: number }>();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [corners, setCorners] = useState(START);
  const [held, setHeld] = useState<number>();
  const [glide, setGlide] = useState(false); // corners slide when the app moves them, not while dragging
  const [note, setNote] = useState("Opening the photo…");
  const touched = useRef(false);

  const place = (next: Point[]) => { setGlide(true); setCorners(next); };

  const find = async () => {
    const from = source.current;
    if (!from) return;
    setNote("Finding the book's edges…");
    touched.current = false;
    try {
      const scale = Math.min(1, 900 / Math.max(from.width, from.height)), small = board(Math.round(from.width * scale), Math.round(from.height * scale));
      small.getContext("2d")!.drawImage(from, 0, 0, small.width, small.height);
      const answer = await fetch("/scan/edges", { method: "POST", body: await jpeg(small, 0.85), headers: { "Content-Type": "application/octet-stream" } });
      const found = answer.ok ? ((await answer.json()) as { corners: Point[] | null }).corners : null;
      // Never move the corners under a finger, or after the photo was turned.
      if (touched.current || source.current !== from) return;
      if (found && sound(found)) { place(found); setNote("Edges found. Drag a corner to adjust."); }
      else setNote("Drag the corners to the edges of the book.");
    } catch {
      setNote("Drag the corners to the edges of the book.");
    }
  };

  const show = (canvas: HTMLCanvasElement) => { source.current = canvas; setSize({ w: canvas.width, h: canvas.height }); };

  const open = useEffectEvent(async (still: () => boolean) => {
    try {
      const picture = await createImageBitmap(photo);
      if (!still()) return;
      const scale = Math.min(1, WORK / Math.max(picture.width, picture.height));
      const canvas = board(Math.round(picture.width * scale), Math.round(picture.height * scale));
      canvas.getContext("2d", { willReadFrequently: true })!.drawImage(picture, 0, 0, canvas.width, canvas.height);
      picture.close();
      show(canvas);
      await find();
    } catch {
      if (still()) setNote("This photo can't be opened here. Choose a JPG, PNG or WebP picture.");
    }
  });
  useEffect(() => {
    let here = true;
    dialog.current?.showModal();
    const timer = setTimeout(() => void open(() => here), 0);
    return () => { here = false; clearTimeout(timer); };
  }, []);

  // Fit the photo to the space between the top and bottom bars.
  useEffect(() => {
    const el = stage.current;
    if (!el || !size) return;
    const fit = () => {
      const scale = Math.min((el.clientWidth - 40) / size.w, (el.clientHeight - 40) / size.h);
      setBox({ w: size.w * scale, h: size.h * scale });
    };
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [size]);
  useEffect(() => {
    const canvas = view.current, from = source.current;
    if (!canvas || !from || !size) return;
    canvas.width = size.w; canvas.height = size.h;
    canvas.getContext("2d")!.drawImage(from, 0, 0);
  }, [size]);

  /** The magnifier shows what is under the finger. */
  const magnify = ([x, y]: Point) => {
    const glass = loupe.current, from = source.current;
    if (!glass || !from) return;
    const g = glass.getContext("2d")!, reach = Math.max(from.width, from.height) / 14;
    g.fillStyle = "#000"; g.fillRect(0, 0, 240, 240);
    g.drawImage(from, x * from.width - reach, y * from.height - reach, reach * 2, reach * 2, 0, 0, 240, 240);
    g.strokeStyle = "#fff"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(120, 96); g.lineTo(120, 144); g.moveTo(96, 120); g.lineTo(144, 120); g.stroke();
  };
  const move = (i: number, to: Point) => {
    const next = corners.map((c, k) => (k === i ? [keep(to[0]), keep(to[1])] as Point : c));
    touched.current = true;
    setGlide(false);
    if (sound(next)) { setCorners(next); magnify(next[i]); }
  };

  const turn = () => {
    const from = source.current;
    if (!from) return;
    const canvas = board(from.height, from.width), g = canvas.getContext("2d", { willReadFrequently: true })!;
    g.translate(from.height, 0); g.rotate(Math.PI / 2); g.drawImage(from, 0, 0);
    show(canvas);
    setGlide(false);
    setCorners([3, 0, 1, 2].map((k) => [1 - corners[k][1], corners[k][0]]));
    setNote("Drag a corner to adjust.");
  };

  const finish = async () => {
    const from = source.current;
    if (!from) return;
    const real = corners.map(([x, y]) => [x * from.width, y * from.height] as Point), { width, height } = flatSize(real, 1200);
    const canvas = board(width, height), g = canvas.getContext("2d")!, out = g.createImageData(width, height);
    if (!flatten(from.getContext("2d")!.getImageData(0, 0, from.width, from.height), real, out)) return setNote("Move the corners further apart.");
    g.putImageData(out, 0, 0);
    const picture = await jpeg(canvas, 0.92);
    if (picture) onDone(picture);
  };

  const outline = corners.map(([x, y]) => `${x * 100}% ${y * 100}%`);
  return (
    <dialog ref={dialog} aria-label="Crop the cover" className="cropper" onCancel={(e) => { e.preventDefault(); onCancel(); }}>
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center justify-between px-3 pt-[env(safe-area-inset-top)]">
          <button type="button" className="press min-h-12 rounded-full px-4 font-semibold" onClick={onCancel}>Cancel</button>
          <p className="text-lg font-bold">Crop cover</p>
          <button type="button" className="press min-h-10 rounded-full bg-[#2f6df0] px-5 font-semibold disabled:opacity-40" disabled={!size} onClick={() => void finish()}>Done</button>
        </div>
        <div ref={stage} className="relative flex min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden">
          <div className="relative" style={{ width: box.w, height: box.h }}>
            <canvas ref={view} className="size-full rounded-sm" />
            <div aria-hidden="true" className="absolute inset-0 bg-black/60" style={{ clipPath: `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${[...outline, outline[0]].join(", ")})`, transition: glide ? "clip-path .35s cubic-bezier(.2,.8,.2,1)" : "none" }} />
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
              <polygon points={corners.map(([x, y]) => `${x * 100},${y * 100}`).join(" ")} fill="none" stroke="#74a9ff" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </svg>
            {size && corners.map(([x, y], i) => (
              <button key={NAMES[i]} type="button" aria-label={`${NAMES[i]} corner. Use the arrow keys to move it.`}
                className="absolute -ml-7 -mt-7 flex size-14 touch-none items-center justify-center rounded-full"
                style={{ left: `${x * 100}%`, top: `${y * 100}%`, transition: glide ? "left .35s cubic-bezier(.2,.8,.2,1), top .35s cubic-bezier(.2,.8,.2,1)" : "none" }}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); touched.current = true; setHeld(i); magnify([x, y]); }}
                onPointerMove={(e) => {
                  if (held !== i) return;
                  const at = view.current!.getBoundingClientRect();
                  move(i, [(e.clientX - at.left) / at.width, (e.clientY - at.top) / at.height]);
                }}
                onPointerUp={() => setHeld(undefined)} onPointerCancel={() => setHeld(undefined)}
                onKeyDown={(e) => {
                  const step = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Point>)[e.key];
                  if (step) { e.preventDefault(); move(i, [x + step[0] * 0.005, y + step[1] * 0.005]); }
                }}>
                <span className={`rounded-full border-3 border-white bg-[#2f6df0] shadow-lift transition-[width,height] ${held === i ? "size-9" : "size-6"}`} />
              </button>
            ))}
          </div>
          <canvas ref={loupe} width={240} height={240} aria-hidden="true"
            className={`pointer-events-none absolute top-3 size-30 rounded-full border-3 border-white shadow-lift transition-opacity ${held === undefined ? "opacity-0" : ""} ${held !== undefined && corners[held][0] < 0.5 ? "right-4" : "left-4"}`} />
        </div>
        <p role="status" className="px-5 pt-2 text-center text-sm text-white/80">{note}</p>
        <div className="mx-auto flex w-full max-w-md px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-1">
          <Tool icon="wand" text="Find edges" disabled={!size} onClick={() => void find()} />
          <Tool icon="turn" text="Rotate" disabled={!size} onClick={turn} />
          <Tool icon="full" text="Whole photo" disabled={!size} onClick={() => { touched.current = true; place(WHOLE); setNote("The whole photo will be used."); }} />
        </div>
      </div>
    </dialog>
  );
}
