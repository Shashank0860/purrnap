import type { Cooldown } from '../domain/types'
import { googleCalendarUrl } from '../services/calendar/calendarExport'
import {
  exportCooldownCalendarFile,
  openGoogleCalendar,
} from '../services/calendar/calendarActions'
import { isNativeApp } from '../services/platform/capacitorRuntime'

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
  const description = `${groupName} is ready on ${accountName}. Purrnap reminder.`
  const calendarUrl = googleCalendarUrl(cooldown, title, description)

  return (
    <span className="flex flex-wrap gap-2">
      <button
        className="rounded-lg border border-ink px-2 py-1 font-bold"
        onClick={() =>
          void exportCooldownCalendarFile(cooldown, accountName, groupName).catch(
            () => undefined,
          )
        }
        type="button"
      >
        .ics
      </button>
      <a
        className="rounded-lg border border-ink px-2 py-1 font-bold"
        href={calendarUrl}
        onClick={(event) => {
          if (!isNativeApp()) return
          event.preventDefault()
          void openGoogleCalendar(cooldown, accountName, groupName).catch(
            () => undefined,
          )
        }}
        rel="noreferrer"
        target="_blank"
      >
        Google Calendar
      </a>
    </span>
  )
}