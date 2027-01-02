import { addDays } from './dates';

export interface CalendarEvent {
  uid: string;
  date: string;
  title: string;
  description?: string;
}

const escapeText = (text: string) => text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Dobra linhas a 75 octetos (RFC 5545) sem partir caracteres acentuados. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let out = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      out += '\r\n ';
      size = 1;
    }
    out += char;
    size += bytes;
  }
  return out;
}

/** Eventos de dia inteiro: a data é a mesma em Europe/Lisbon, sem conversões de fuso. */
export function toIcs(events: CalendarEvent[], now: Date = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const compact = (iso: string) => iso.replace(/-/g, '');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', "PRODID:-//Machado's Family//PT", 'CALSCALE:GREGORIAN', 'X-WR-TIMEZONE:Europe/Lisbon',
    ...events.flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${e.uid}@machados-family`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(e.date, 1))}`,
      `SUMMARY:${escapeText(e.title)}`,
      ...(e.description ? [`DESCRIPTION:${escapeText(e.description)}`] : []),
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
