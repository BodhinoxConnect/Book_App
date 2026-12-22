import Link from "next/link";
import { Icon } from "./icon";

/** The bar at the top of a page: a back arrow and title, or on main pages a big title that shrinks into it. */
export function AppBar({ title, note, back, children }: { title?: string; note?: string; back?: string; children?: React.ReactNode }) {
  return (
    <>
      <header className={`${title ? "bg-paper/70" : "bg-paper/30"} sticky top-0 z-20 mx-[calc(50%-50vw)] px-[calc(50vw-50%-0.5rem)] pt-[env(safe-area-inset-top)] backdrop-blur-xl`}>
        <div className="flex h-16 items-center gap-1">
          {back
            ? <><Link href={back} className="round" aria-label="Back"><Icon name="back" /></Link>{title && <h1 className="min-w-0 truncate text-xl font-bold">{title}</h1>}</>
            : <span aria-hidden="true" className="small-title truncate pl-4 text-xl font-bold">{title}</span>}
          <div className="ml-auto flex items-center">{children}</div>
        </div>
      </header>
      {!back && (
        <div className="big-title px-2 pb-9 pt-5 text-center">
          <h1 className="text-[2.5rem] font-bold leading-tight">{title}</h1>
          {note && <p className="mt-1 text-soft">{note}</p>}
        </div>
      )}
    </>
  );
}
