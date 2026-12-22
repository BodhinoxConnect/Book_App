/** The cover picture, or the title on a plain board when there is none. */
export function Cover({ id, version, title }: { id: number; version?: Date; title: string }) {
  if (!version)
    return (
      <div className="flex aspect-2/3 items-center justify-center rounded border border-line bg-card p-3 text-center text-sm text-soft">
        <span className="line-clamp-5">{title}</span>
      </div>
    );
  return (
    // Covers are private and already small, so the public image optimizer isn't used.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/covers/${id}?v=${version.getTime()}`} alt="" loading="lazy" decoding="async"
      className="aspect-2/3 w-full rounded border border-line bg-card object-contain" />
  );
}
