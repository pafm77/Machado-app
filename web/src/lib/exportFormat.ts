// Pure helpers shared by calendar generation and regression tests.
export function calendarDateSpan(iso: string): { start: string; end: string } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T12:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return null;
  date.setUTCDate(date.getUTCDate() + 1);
  const end = date.toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(end)) return null;
  return { start: iso.replace(/-/g, ''), end: end.replace(/-/g, '') };
}

export function calendarText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

// RFC 5545 line folding uses UTF-8 bytes, not JS character count.
export function foldCalendarLine(value: string): string {
  const encoder = new TextEncoder();
  let result = '';
  let bytes = 0;
  for (const char of value) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) { result += '\r\n '; bytes = 1; }
    result += char;
    bytes += size;
  }
  return result;
}
