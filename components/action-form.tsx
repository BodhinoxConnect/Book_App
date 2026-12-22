"use client";
import { useState, useTransition } from "react";

export type FormResult = { error?: string; ok?: string } | undefined;

/** Runs a server action, keeps what was typed when it fails, and shows the message. */
export function ActionForm({ action, submit, confirm, quiet, children, className }: {
  action: (form: FormData) => Promise<FormResult>;
  submit: string; confirm?: string; quiet?: boolean; children?: React.ReactNode; className?: string;
}) {
  const [result, setResult] = useState<FormResult>();
  const [pending, start] = useTransition();
  return (
    <form
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const form = new FormData(event.currentTarget);
        start(async () => {
          try {
            setResult(await action(form));
          } catch (error) {
            // A redirect also arrives as an error; let Next.js handle it.
            if (error && typeof error === "object" && "digest" in error && String(error.digest).startsWith("NEXT_")) throw error;
            setResult({ error: "That didn't go through. Check your connection and try again." });
          }
        });
      }}
    >
      {children}
      <button className={quiet ? "btn-quiet" : "btn"} disabled={pending}>{pending ? "Please wait…" : submit}</button>
      <p role="status" className={`text-sm ${result ? "mt-2" : ""} ${result?.error ? "text-warn" : "text-soft"}`}>
        {result?.error ?? result?.ok}
      </p>
    </form>
  );
}
