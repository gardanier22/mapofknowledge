// Formats a "YYYY-MM-DD" study date, e.g. "Dec 10, 2026".
// Uses UTC on purpose: the date has no time, so no time zone should shift it.
export function formatStudyDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    dateStyle: "medium",
  });
}
