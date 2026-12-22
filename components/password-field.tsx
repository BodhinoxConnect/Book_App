"use client";
import { useState } from "react";

/** Password box with an eye button that shows or hides what was typed. */
export function PasswordField() {
  const [shown, setShown] = useState(false);
  return (
    <div className="mb-5">
      <label className="label" htmlFor="password">Password</label>
      <div className="relative">
        <input id="password" className="field password pr-12" name="password" type={shown ? "text" : "password"}
          autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
        <button type="button" onClick={() => setShown(!shown)}
          aria-label={shown ? "Hide password" : "Show password"} title={shown ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-full text-soft hover:text-ink">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {shown && <path d="M4 4l16 16" />}
          </svg>
        </button>
      </div>
    </div>
  );
}
