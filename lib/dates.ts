const ZONE = "Asia/Kolkata";

/** Today's date in India, as YYYY-MM-DD, wherever the server runs. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date());

/** Parses YYYY-MM-DD strictly. Returns null when it isn't a real date. */
export function parseDay(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text) ? date : null;
}

export const dayText = (date: Date) => date.toISOString().slice(0, 10);

export const showDay = (date: Date) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);

export const isOverdue = (loan: { dueOn: Date | null; returnedOn: Date | null }) =>
  !loan.returnedOn && !!loan.dueOn && dayText(loan.dueOn) < today();
