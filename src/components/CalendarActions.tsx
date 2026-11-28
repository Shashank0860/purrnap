import type { Cooldown } from '../domain/types'
import { googleCalendarUrl, makeIcs } from '../services/calendar/calendarExport'

export function CalendarActions({
  cooldown,
  accountName,
  groupName,
}: {
  cooldown: Cooldown
  accountName: string
  groupName: string
}) {
  const title = `${accountName} woke up — ${groupName}`
  const description = `${groupName} is ready on ${accountName}. CatNap reminder.`
  function downloadIcs() {
    const blob = new Blob([makeIcs(cooldown, title, description)], {
      type: 'text/calendar;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `catnap-${cooldown.id}.ics`
    anchor.click()
    URL.revokeObjectURL(url)
  }
  return (
    <span className="flex flex-wrap gap-2">
      <button
        className="rounded-lg border border-ink px-2 py-1 font-bold"
        onClick={downloadIcs}
        type="button"
      >
        .ics
      </button>
      <a
        className="rounded-lg border border-ink px-2 py-1 font-bold"
        href={googleCalendarUrl(cooldown, title, description)}
        rel="noreferrer"
        target="_blank"
      >
        Google Calendar
      </a>
    </span>
  )
}
