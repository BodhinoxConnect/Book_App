/** Five stars. Pressing the chosen star again removes the rating. */
export function Rating({ value, onChange }: { value: number; onChange: (stars: number) => void }) {
  return (
    <div role="group" aria-label="Rating" className="flex items-center">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${n} of 5`} aria-pressed={value === n} onClick={() => { navigator.vibrate?.(8); onChange(value === n ? 0 : n); }}
          className={`round ${n <= value ? "text-[#e08a00] dark:text-[#ffc24b]" : "text-soft"}`}>
          <svg key={n <= value ? "on" : "off"} className={n <= value ? "pop" : ""} style={{ animationDelay: `${n * 35}ms` }} aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill={n <= value ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.500" strokeLinejoin="round">
            <path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.900-5.200 2.900 1-5.900L3.500 9.700l5.900-.8L12 3.500Z" />
          </svg>
        </button>
      ))}
    </div>
  );
}
