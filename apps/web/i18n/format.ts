// Purpose: Consistent locale-aware message templating and number/date formatting using Latin digits (0-9).
import type { Locale } from "./types";

/** Replaces `{key}` placeholders in dictionary templates safely. */
export function formatMessage(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

/** Formats numbers consistently with Western Arabic (Latin) digits across EN and HI. */
export function formatNumber(value: number, locale: Locale): string {
  const tag = locale === "hi" ? "hi-IN-u-nu-latn" : "en-US";
  return new Intl.NumberFormat(tag).format(value);
}

/** Formats an ISO YYYY-MM-DD string consistently across dashboard, chart, and tables with Latin digits. */
export function formatIsoDate(isoDate: string, locale: Locale): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  const tag = locale === "hi" ? "hi-IN-u-nu-latn" : "en-US";
  return new Intl.DateTimeFormat(tag, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

/** Formats short axis dates (e.g. "Oct 18" / "18 अक्तू") with Latin digits. */
export function formatAxisDate(isoDate: string, locale: Locale): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate.slice(5);
  }
  const tag = locale === "hi" ? "hi-IN-u-nu-latn" : "en-US";
  return new Intl.DateTimeFormat(tag, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}
