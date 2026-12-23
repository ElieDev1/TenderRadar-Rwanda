const KIGALI = "Africa/Kigali";
const DAY = 24 * 60 * 60 * 1000;

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: KIGALI });
const timeFormat = new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone: KIGALI });
const isoDay = new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone: KIGALI });
const countryNames = new Intl.DisplayNames("en", { type: "region" });

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));

export function formatDeadline(iso: string, hasTime: boolean) {
  const date = formatDate(iso);
  return hasTime ? `${date}, ${timeFormat.format(new Date(iso))} Kigali time` : date;
}

/** Whole calendar days until the date, counted in Kigali. */
export function daysUntil(iso: string, now = new Date()) {
  const day = (date: Date) => Date.parse(isoDay.format(date));
  return Math.round((day(new Date(iso)) - day(now)) / DAY);
}

export function describeDaysLeft(days: number) {
  if (days <= 0) return "Closes today";
  if (days === 1) return "Closes tomorrow";
  return `${days} days left`;
}

export function formatCountry(code: string) {
  return countryNames.of(code) ?? code;
}

export function formatValue(min: string | null, max: string | null, currency: string) {
  const amount = (value: string) =>
    Number(value).toLocaleString("en", { maximumFractionDigits: 2 });
  if (min && max) {
    return Number(min) === Number(max)
      ? `${currency} ${amount(min)}`
      : `${currency} ${amount(min)} to ${amount(max)}`;
  }
  if (min) return `From ${currency} ${amount(min)}`;
  if (max) return `Up to ${currency} ${amount(max)}`;
  return null;
}

export function formatFileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
