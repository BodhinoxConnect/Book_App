import { Icon } from "./icon";

/** The cover picture, or the title on a coloured board when there is none. */
export function Cover({ id, version, title, whole }: { id: number; version?: Date; title: string; whole?: boolean }) {
  if (!version)
    return (
      <div className="flex aspect-5/7 flex-col items-center justify-center gap-2 rounded-[18px] bg-linear-to-br from-[#4a6fd8] via-[#6a55c4] to-[#a34f96] p-3 text-center font-semibold text-white shadow-lift">
        <span className="opacity-80"><Icon name="library" /></span>
        {title && <span className="line-clamp-5">{title}</span>}
      </div>
    );
  return (
    // Covers are private and already small, so the public image optimizer isn't used.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/covers/${id}?v=${version.getTime()}`} alt="" loading="lazy" decoding="async"
      className={`w-full rounded-[18px] bg-card shadow-lift ${whole ? "" : "aspect-5/7 object-cover"}`} />
  );
}
