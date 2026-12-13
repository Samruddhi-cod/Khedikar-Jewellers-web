/** "Today" for the shop is always the Indian calendar day, regardless of server timezone. */
const IST = "Asia/Kolkata";

export function istDayKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
export function isTodayIST(d: Date | string | null | undefined): boolean {
  if (!d) return false;
  return istDayKey(new Date(d)) === istDayKey(new Date());
}
export function formatDateTime(d: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  }).format(new Date(d));
}
export function formatDate(d: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: IST, day: "numeric", month: "short", year: "numeric" }).format(new Date(d));
}
