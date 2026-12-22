"use client";
import { useLinkStatus } from "next/link";

/** Inside a link: a small spinner when the page takes a moment to open. */
export function Opening() {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden="true" className="opening absolute inset-0 flex items-center justify-center rounded-[18px] bg-black/30"><span className="size-9 animate-spin rounded-full border-3 border-white/40 border-t-white" /></span> : null;
}
