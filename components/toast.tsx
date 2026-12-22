"use client";
import { useEffect, useState } from "react";

/** Shows a short message above the bottom bar. */
export const toast = (text: string) => window.dispatchEvent(new CustomEvent("toast", { detail: text }));

export function Toaster() {
  const [message, setMessage] = useState<{ text: string; id: number }>();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, id = 0;
    const show = (event: Event) => {
      clearTimeout(timer);
      setMessage({ text: (event as CustomEvent<string>).detail, id: ++id });
      timer = setTimeout(() => setMessage(undefined), 2400);
    };
    window.addEventListener("toast", show);
    return () => { clearTimeout(timer); window.removeEventListener("toast", show); };
  }, []);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6rem)] z-40 flex justify-center px-6">
      {message && <p key={message.id} className="toast rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper shadow-lift">{message.text}</p>}
    </div>
  );
}
