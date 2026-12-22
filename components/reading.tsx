"use client";
import { useEffect, useRef, useState } from "react";
import { saveReading } from "@/app/actions";
import { STATUSES } from "@/lib/labels";
import { Rating } from "./rating";
import { toast } from "./toast";

type Values = { status: string; rating: number; notes: string };

/** Status, stars and notes. Everything saves by itself. */
export function Reading({ id, start }: { id: number; start: Values }) {
  const [values, setValues] = useState(start);
  const [failed, setFailed] = useState("");
  const wanted = useRef(start), saved = useRef(start);
  const busy = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** One save at a time, always with the newest values. */
  const save = async () => {
    clearTimeout(timer.current);
    if (busy.current) return;
    busy.current = true;
    try {
      while (wanted.current !== saved.current) {
        const sending = wanted.current, form = new FormData();
        form.set("status", sending.status); form.set("rating", String(sending.rating || "")); form.set("notes", sending.notes);
        const answer = await saveReading(id, form);
        if (answer?.error) { setFailed(answer.error); return; }
        saved.current = sending;
        setFailed("");
        toast("Saved");
      }
    } catch {
      setFailed("Not saved. Check your connection.");
    } finally {
      busy.current = false;
    }
  };
  const change = (part: Partial<Values>, wait = 0) => {
    wanted.current = { ...wanted.current, ...part };
    setValues(wanted.current);
    clearTimeout(timer.current);
    timer.current = setTimeout(save, wait);
  };
  // Don't lose the last words when the app is closed or another page opens.
  const latest = useRef(save);
  useEffect(() => { latest.current = save; });
  useEffect(() => {
    const now = () => { if (wanted.current !== saved.current) void latest.current(); };
    document.addEventListener("visibilitychange", now);
    return () => { document.removeEventListener("visibilitychange", now); now(); };
  }, []);

  const keys = Object.keys(STATUSES);
  return (
    <div className="card">
      <fieldset className="relative mb-4 flex rounded-full bg-fill p-1">
        <legend className="sr-only">Status</legend>
        <span aria-hidden="true" className="absolute inset-y-1 left-1 rounded-full bg-button transition-transform duration-300 ease-spring motion-reduce:transition-none"
          style={{ width: `calc((100% - 0.5rem) / ${keys.length})`, transform: `translateX(${keys.indexOf(values.status) * 100}%)` }} />
        {Object.entries(STATUSES).map(([k, v]) => (
          <label key={k} className="relative flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full px-2 text-sm font-semibold text-soft transition-colors has-checked:text-on-button has-focus-visible:outline-3 has-focus-visible:outline-accent">
            <input type="radio" name="status" value={k} checked={values.status === k} onChange={() => change({ status: k })} className="sr-only" />{v}
          </label>
        ))}
      </fieldset>
      <Rating value={values.rating} onChange={(rating) => change({ rating })} />
      <label className="mt-3 block"><span className="label">Notes</span>
        <textarea className="field block field-sizing-content min-h-28" name="notes" value={values.notes} maxLength={20000} placeholder="Write anything. It saves by itself."
          onChange={(e) => change({ notes: e.target.value }, 900)} onBlur={() => { if (wanted.current !== saved.current) void save(); }} /></label>
      {failed && <p role="alert" className="mt-2 text-sm text-danger">{failed} <button type="button" className="min-h-10 font-semibold underline" onClick={() => void save()}>Try again</button></p>}
    </div>
  );
}
