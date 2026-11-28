import type { Cooldown } from '../../domain/types'
function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}
function stamp(value: number): string {
  return new Date(value)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
}
export function makeIcs(
  cooldown: Cooldown,
  title: string,
  description: string,
): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CatNap//Meow//EN',
    'BEGIN:VEVENT',
    `UID:${escapeIcs(cooldown.id)}@catnap.local`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(cooldown.resetAt)}`,
    `DTEND:${stamp(cooldown.resetAt + 60_000)}`,
    `SUMMARY:${escapeIcs(title)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:PT0M',
    `DESCRIPTION:${escapeIcs(title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
export function googleCalendarUrl(
  cooldown: Cooldown,
  title: string,
  description: string,
): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details: description,
    dates: `${stamp(cooldown.resetAt)}/${stamp(cooldown.resetAt + 60_000)}`,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}
