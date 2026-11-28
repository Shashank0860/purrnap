import type { Result } from './types'

export type ExactTimeError = 'empty' | 'invalid' | 'in_past'

export interface ParsedExactTime {
  ms: number
  ambiguous: boolean
}

const exactTimePattern =
  /^(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4})\s*(?:,\s*|\s+)(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i

export function parseExactTime(
  input: string,
  now: number,
): Result<ParsedExactTime, ExactTimeError> {
  const trimmed = input.trim()
  if (trimmed.length === 0) return { ok: false, error: 'empty' }

  const match = exactTimePattern.exec(trimmed)
  if (!match) return { ok: false, error: 'invalid' }

  const first = Number(match[1])
  const second = Number(match[2])
  const year = Number(match[3])
  const hourText = Number(match[4])
  const minute = Number(match[5])
  const secondText = Number(match[6] ?? '0')
  const meridiem = match[7]?.toUpperCase()

  if (first > 12 && second > 12) return { ok: false, error: 'invalid' }

  let month = first
  let day = second
  if (first > 12) {
    day = first
    month = second
  }

  let hour = hourText
  if (meridiem) {
    if (hour < 1 || hour > 12) return { ok: false, error: 'invalid' }
    hour = (hour % 12) + (meridiem === 'PM' ? 12 : 0)
  } else if (hour > 23) {
    return { ok: false, error: 'invalid' }
  }
  if (minute > 59 || secondText > 59) return { ok: false, error: 'invalid' }

  const date = new Date(year, month - 1, day, hour, minute, secondText, 0)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute ||
    date.getSeconds() !== secondText
  ) {
    return { ok: false, error: 'invalid' }
  }

  const ms = date.getTime()
  if (ms <= now) return { ok: false, error: 'in_past' }

  return {
    ok: true,
    value: {
      ms,
      ambiguous: first <= 12 && second <= 12 && first !== second,
    },
  }
}
