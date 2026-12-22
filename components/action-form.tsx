"use client";
import { useRef, useState, useTransition } from "react";

import { toast } from "./toast";

export type FormResult = { error?: string; ok?: string } | undefined;

/** Runs a server action, keeps what was typed when it fails, and shows the message. */
export function ActionForm({ action, submit, confirm, done, look = "btn", children, className }: {
  action: (form: FormData) => Promise<FormResult>;
  submit: string; confirm?: string; done?: string; look?: string; children?: React.ReactNode; className?: string;
}) {
  const [result, setResult] = useState<FormResult>();
  const [pending, start] = useTransition();
  const sheet = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const run = () => {
    const data = new FormData(form.current!);
    start(async () => {
      try {
        const answer = await action(data);
        setResult(answer);
        if (done && !answer?.error) toast(done);
      } catch (error) {
        // A redirect also arrives as an error; let Next.js handle it.
        if (error && typeof error === "object" && "digest" in error && String(error.digest).startsWith("NEXT_")) throw error;
        setResult({ error: "That didn't go through. Check your connection and try again." });
      }
    });
  };
  return (
    <form ref={form} className={className}
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm) sheet.current?.showModal(); else run();
      }}>
      {children}
      <button className={look} disabled={pending}>{pending ? "Please wait…" : submit}</button>
      <p role="status" className={`text-sm ${result ? "mt-2" : ""} ${result?.error ? "text-danger" : "text-soft"}`}>
        {result?.error ?? result?.ok}
      </p>
      {confirm && (
        <dialog ref={sheet} className="sheet" aria-label={submit} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
          <p className="mb-6 text-lg wrap-break-word">{confirm}</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn-quiet" onClick={() => sheet.current?.close()}>Cancel</button>
            <button type="button" className="btn-danger" onClick={() => { sheet.current?.close(); run(); }}>{submit}</button>
          </div>
        </dialog>
      )}
    </form>
  );
}
