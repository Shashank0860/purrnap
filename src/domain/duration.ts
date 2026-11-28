import type { Result } from './types'

export type DurationError = 'empty' | 'invalid' | 'no_unit' | 'zero'

const unitMilliseconds: Record<string, number> = {
  d: 86_400_000,
  day: 86_400_000,
  days: 86_400_000,
  h: 3_600_000,
  hr: 3_600_000,
  hrs: 3_600_000,
  hour: 3_600_000,
  hours: 3_600_000,
  m: 60_000,
  min: 60_000,
  mins: 60_000,
  minute: 60_000,
  minutes: 60_000,
  s: 1_000,
  sec: 1_000,
  secs: 1_000,
  second: 1_000,
  seconds: 1_000,
}

const partPattern =
  /^(\d+)\s*(days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)/i

export function parseDuration(input: string): Result<number, DurationError> {
  const trimmed = input.trim()
  if (trimmed.length === 0) return { ok: false, error: 'empty' }
  if (/^\d+$/.test(trimmed)) return { ok: false, error: 'no_unit' }

  let remaining = trimmed
  let totalMs = 0
  let sawPart = false
  let sawPositiveValue = false
  const seenUnits = new Set<string>()

  while (remaining.length > 0) {
    const match = partPattern.exec(remaining)
    if (!match) return { ok: false, error: 'invalid' }

    const value = Number(match[1])
    const unit = match[2].toLowerCase()
    const unitMs = unitMilliseconds[unit]
    if (unitMs === undefined || !Number.isSafeInteger(value)) {
      return { ok: false, error: 'invalid' }
    }
    if (seenUnits.has(unitMs.toString())) return { ok: false, error: 'invalid' }
    seenUnits.add(unitMs.toString())

    sawPart = true
    sawPositiveValue ||= value > 0
    totalMs += value * unitMs
    if (!Number.isSafeInteger(totalMs)) return { ok: false, error: 'invalid' }

    remaining = remaining.slice(match[0].length)
    if (remaining.length === 0) break

    const separator = /^(?:\s*and\s*|\s*,\s*|\s+)/i.exec(remaining)
    if (separator) remaining = remaining.slice(separator[0].length)
    if (remaining.length === 0) return { ok: false, error: 'invalid' }
  }

  if (!sawPart) return { ok: false, error: 'invalid' }
  if (!sawPositiveValue) return { ok: false, error: 'zero' }
  return { ok: true, value: totalMs }
}
