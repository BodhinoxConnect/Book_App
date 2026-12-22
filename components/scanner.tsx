"use client";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { submitBook } from "@/app/actions";
import type { ScanResult } from "@/lib/scan";
import { BookCard } from "./book-card";
import { BookForm } from "./book-form";
import { Icon } from "./icon";

type View = { step: "start" | "camera" | "checking" | "result" | "add"; result?: ScanResult; message?: string };

const FRAME = 0.88; // how much of the height on screen the guide frame covers

/** A JPEG of part of a picture, made small enough to send quickly. */
function shrink(source: CanvasImageSource, x: number, y: number, w: number, h: number, longest: number) {
  const scale = Math.min(1, longest / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d")!.drawImage(source, x, y, w, h, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
}

async function ask(picture: Blob, live: boolean): Promise<ScanResult | { error: string }> {
  try {
    const r = await fetch(`/scan/check${live ? "?live" : ""}`, { method: "POST", body: picture, headers: { "Content-Type": "application/octet-stream" } });
    if (r.status === 401) { location.reload(); return { error: "Please sign in again." }; }
    return await r.json();
  } catch {
    return { error: "No connection. Check your internet and try again." };
  }
}

export function Scanner({ categories }: { categories: string[] }) {
  const [view, setView] = useState<View>({ step: "start" });
  const [photo, setPhoto] = useState<{ blob: Blob; url: string }>();
  const [isbn, setIsbn] = useState<{ isbn: string; details: Extract<ScanResult, { status: "barcode" }>["details"] }>();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream>(undefined);
  const round = useRef(0); // changes whenever scanning stops, so late answers are ignored

  const stop = useCallback(() => {
    round.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = undefined;
  }, []);
  useEffect(() => stop, [stop]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const keep = (blob: Blob) => setPhoto({ blob, url: URL.createObjectURL(blob) });

  /** The part of the camera picture inside the guide frame. */
  const grab = (longest: number) => {
    const v = video.current;
    if (!v?.videoWidth) return Promise.resolve(null);
    // The picture fills its box, so its edges are cut off. Only what is on screen counts.
    const scale = Math.max(v.clientWidth / v.videoWidth, v.clientHeight / v.videoHeight);
    const h = (v.clientHeight * FRAME) / scale, w = Math.min(v.clientWidth / scale, (h * 2) / 3);
    return shrink(v, (v.videoWidth - w) / 2, (v.videoHeight - h) / 2, w, h, longest);
  };

  /** Shows an answer, and remembers a barcode for the "add" form. */
  const show = (result: ScanResult) => {
    if (result.status === "barcode") setIsbn({ isbn: result.isbn, details: result.details });
    setView({ step: "result", result });
  };

  const openCamera = async () => {
    stop();
    const mine = round.current;
    setPhoto(undefined);
    try {
      if (!navigator.mediaDevices) throw new Error("no camera");
      const opened = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (mine !== round.current) return opened.getTracks().forEach((t) => t.stop());
      stream.current = opened;
    } catch {
      return setView({ step: "start", message: "The camera didn't open. Allow the camera for this site in your browser, or use “Choose a photo”." });
    }
    setView({ step: "camera", message: "Looking for the book…" });
    // Live scan: look at one picture after another until something is recognised.
    for (let tries = 1; mine === round.current; tries++) {
      await new Promise((r) => setTimeout(r, 500));
      if (video.current && video.current.srcObject !== stream.current) { video.current.srcObject = stream.current ?? null; await video.current.play().catch(() => {}); }
      const frame = mine === round.current ? await grab(1000) : null;
      if (!frame) continue;
      const answer = await ask(frame, true);
      if (mine !== round.current) return;
      if ("error" in answer) setView({ step: "camera", message: answer.error });
      else if (answer.status === "found" || answer.status === "barcode") {
        // A barcode shows the back of the book, so its picture is no use as a cover.
        if (answer.status === "found") keep(frame);
        stop();
        return show(answer);
      } else setView({ step: "camera", message: tries < 4 ? "Looking for the book…" : "Not recognised yet. Hold it steady inside the frame, or press “Take photo” to check it now." });
    }
  };

  // Choosing "scan" opens the camera straight away.
  const openFirst = useEffectEvent(openCamera);
  useEffect(() => {
    const timer = setTimeout(openFirst, 0);
    return () => clearTimeout(timer);
  }, []);

  /** One photo gets a final answer. */
  const check = async (blob: Blob) => {
    stop();
    const mine = round.current;
    keep(blob);
    setView({ step: "checking" });
    const answer = await ask(blob, false);
    if (mine !== round.current) return;
    if ("error" in answer) setView({ step: "start", message: answer.error });
    else show(answer);
  };

  const choose = async (file: File | undefined) => {
    if (!file) return;
    let small: Blob | null = null;
    try {
      const bitmap = await createImageBitmap(file);
      small = await shrink(bitmap, 0, 0, bitmap.width, bitmap.height, 1800);
      bitmap.close();
    } catch { /* The server can read some pictures that the browser can't. */ }
    await check(small ?? file);
  };

  const again = () => { setIsbn(undefined); void openCamera(); };
  const picker = (look: string, face: React.ReactNode) => (
    <label className={`${look} cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent`}>{face}
      <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
    </label>
  );
  const { step, result, message } = view;

  if (step === "add") {
    const known = isbn?.details;
    return (
      <>
        <h2 className="mb-2 px-2 text-2xl font-bold">Add this book</h2>
        <p className="mb-4 px-2 text-soft">{known ? "These details came from the barcode. Check them, then save." : "Type the title and author from the cover. The app warns you if a similar title is already there."}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo && <img src={photo.url} alt="Your photo of the cover" className="mx-auto mb-5 h-52 rounded-[18px] object-contain shadow-lift" />}
        <BookForm isNew hasPhoto={Boolean(photo)} categories={categories} submit="Add to my collection"
          book={{ isbn: isbn?.isbn, title: known?.title, titleEnglish: known?.language === "en" ? known.title : undefined, author: known?.author, authorEnglish: known?.author, publisher: known?.publisher, language: known?.language }}
          action={async (form) => {
            const chosen = form.get("cover");
            if (photo && !(chosen instanceof File && chosen.size)) form.set("cover", photo.blob, "cover.jpg");
            return submitBook(null, form);
          }} />
        <button type="button" className="btn-quiet mt-4 w-full" onClick={again}>Cancel and scan again</button>
      </>
    );
  }

  return (
    <>
      {(step === "start" || step === "camera") && <p className="mb-4 px-2 text-soft">Point the camera at the front cover to see if you already have it. The barcode on the back works too.</p>}
      {step === "camera" && (
        <div className="relative mx-auto mb-4 h-[min(58dvh,125vw)] max-w-lg overflow-hidden rounded-[30px] bg-black">
          <video ref={video} playsInline muted autoPlay aria-label="Camera" className="size-full object-cover" />
          <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 aspect-2/3 max-w-full -translate-x-1/2 -translate-y-1/2 rounded-[22px] border-3 border-white/90" style={{ height: `${FRAME * 100}%` }} />
        </div>
      )}
      <div role="status">
        {message && <p className="mb-4 px-2 text-center">{message}</p>}
        {step === "checking" && <p className="mb-4 py-10 text-center text-lg font-semibold">Checking your collection…</p>}
        {step === "result" && result && <Answer result={result} hasPhoto={Boolean(photo)} />}
      </div>
      {step === "camera" && (
        <div className="grid grid-cols-3 items-start justify-items-center text-center text-xs font-semibold text-soft">
          {picker("press flex flex-col items-center gap-1.5 rounded-2xl pt-2", <><span className="flex size-14 items-center justify-center rounded-full bg-chosen text-ink"><Icon name="photo" /></span>Choose a photo</>)}
          <button type="button" className="press flex flex-col items-center gap-1.5 rounded-2xl" onClick={async () => { const p = await grab(1600); if (p) await check(p); }}>
            <span className="flex size-18 items-center justify-center rounded-full border-4 border-ink"><span className="size-14 rounded-full bg-button" /></span>Take photo
          </button>
          <button type="button" className="press flex flex-col items-center gap-1.5 rounded-2xl pt-2" onClick={() => { stop(); setView({ step: "start" }); }}>
            <span className="flex size-14 items-center justify-center rounded-full bg-chosen text-ink"><Icon name="close" /></span>Close camera
          </button>
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {step === "start" && <button type="button" className="btn" onClick={openCamera}>Open camera</button>}
        {step === "result" && result && result.status !== "unclear" && (
          <button type="button" className={result.status === "found" ? "btn-quiet order-last" : "btn"} onClick={() => setView({ step: "add" })}>
            {result.status === "found" ? "It's a different book, add it" : result.status === "possible" ? "None of these, add it" : "Yes, add it"}
          </button>
        )}
        {step === "result" && (result?.status === "barcode"
          ? <button type="button" className="btn-quiet" onClick={() => void openCamera()}>Check the front cover too</button>
          : <button type="button" className="btn-quiet" onClick={again}>{result?.status === "found" ? "Scan another book" : "Scan again"}</button>)}
        {(step === "start" || result?.status === "unclear") && picker("btn-quiet", "Choose a photo")}
      </div>
    </>
  );
}

function Answer({ result, hasPhoto }: { result: ScanResult; hasPhoto: boolean }) {
  if (result.status === "unclear") return <p className="card mb-4 text-center">The photo is too dark, blurred or plain to compare. Try again in better light.</p>;
  if (result.status === "none")
    return <div className="card mb-5 text-center"><h2 className="mb-1 text-xl font-bold">Not found in your collection</h2><p className="text-soft">No cover here matches your photo. Do you want to add this book?</p></div>;
  if (result.status === "barcode")
    return (
      <div className="mb-5 space-y-3 px-1">
        <h2 className="text-xl font-bold">No book here has this barcode</h2>
        {result.details && <p><strong>{result.details.title}</strong>{result.details.author && `, ${result.details.author}`}</p>}
        {result.books.length > 0 && <><p>You may already have it:</p>{result.books.map((b) => <BookCard key={b.id} book={b} />)}</>}
        <p>{hasPhoto ? "Do you want to add this book?" : "Books added from your photos have no barcode number yet, so check the front cover too before you add it."}</p>
      </div>
    );
  if (result.status === "possible")
    return <div className="mb-5 space-y-3 px-1"><h2 className="text-xl font-bold">Is it one of these?</h2>{result.books.map((b) => <BookCard key={b.id} book={b} />)}</div>;
  const [match, ...others] = result.books;
  return (
    <div className="mb-5 space-y-3 px-1">
      <h2 className="text-xl font-bold text-accent">You already have this book</h2>
      <BookCard book={match} />
      {result.by === "cover" && !others.length && <p className="text-soft">Check the title: books in one series can have covers that look alike.</p>}
      {others.length > 0 && <><p className="text-soft">These covers look alike, so check the title:</p>{others.map((b) => <BookCard key={b.id} book={b} />)}</>}
    </div>
  );
}
