"use client";
import { useEffect, useRef, useState } from "react";
import { Cropper } from "./cropper";
import { Icon } from "./icon";

/** The cover in a book form: take or choose a photo, crop it, and see the result before saving. */
export function CoverField({ current, photo, onPhoto }: { current?: string; photo?: Blob; onPhoto?: (photo: Blob) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [cropping, setCropping] = useState<Blob | undefined>(photo);
  const [original, setOriginal] = useState<Blob | undefined>(photo); // kept, so cropping again loses nothing
  const [chosen, setChosen] = useState<string>();
  const [problem, setProblem] = useState("");
  useEffect(() => () => { if (chosen) URL.revokeObjectURL(chosen); }, [chosen]);

  /** Puts the picture into the form, as if it had been chosen as a file. */
  const use = (picture: Blob) => {
    const files = new DataTransfer();
    files.items.add(new File([picture], "cover.jpg", { type: picture.type || "image/jpeg" }));
    if (input.current) input.current.files = files.files;
    setChosen(URL.createObjectURL(picture));
    setCropping(undefined);
  };
  const again = async () => {
    setProblem("");
    try {
      const picture = original ?? (current ? await fetch(current).then((r) => (r.ok ? r.blob() : Promise.reject())) : undefined);
      if (picture) setCropping(picture);
    } catch {
      setProblem("The cover didn't load. Check your connection and try again.");
    }
  };
  const shown = chosen ?? current;
  return (
    <div className="flex items-center gap-5 sm:col-span-2">
      {shown
        // eslint-disable-next-line @next/next/no-img-element
        ? <img key={shown} src={shown} alt="The cover" className="pop max-h-40 w-28 shrink-0 rounded-[18px] object-contain shadow-lift" />
        : <span className="flex h-38 w-28 shrink-0 items-center justify-center rounded-[18px] border-2 border-dashed border-line text-soft"><Icon name="photo" size={30} /></span>}
      <div className="flex min-w-0 flex-col items-start gap-2">
        <label className="btn-quiet cursor-pointer px-5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent">
          {shown ? "New photo" : "Add cover photo"}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) { setProblem(""); setOriginal(file); setCropping(file); onPhoto?.(file); }
          }} />
        </label>
        {(shown || original) && <button type="button" className="press inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-semibold text-accent" onClick={() => void again()}><Icon name="crop" size={20} />Crop</button>}
        {problem && <p role="alert" className="px-2 text-sm text-danger">{problem}</p>}
      </div>
      <input ref={input} type="file" name="cover" hidden tabIndex={-1} aria-hidden="true" />
      {cropping && <Cropper photo={cropping} onDone={use} onCancel={() => {
        setCropping(undefined);
        // A photo from the camera is still used as it is, so the scan isn't wasted.
        if (cropping === photo && !chosen) use(cropping);
      }} />}
    </div>
  );
}
