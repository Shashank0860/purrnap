import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  makeIcs,
  googleCalendarUrl,
} from '../../src/services/calendar/calendarExport'
import { makeBackup, parseBackup } from '../../src/services/storage/backup'
import { WebNotificationScheduler } from '../../src/services/notifications/WebNotificationScheduler'
import {
  DEFAULT_MODEL_GROUPS,
  DEFAULT_PLAN_PRESETS,
} from '../../src/domain/presets'
import type { Cooldown, Settings } from '../../src/domain/types'

const settings: Settings = { notifyLeadMs: 0, theme: 'system', sound: false }
const cooldown: Cooldown = {
  id: 'wake-1',
  accountId: 'cat-1',
  modelGroupId: 'gemini-4-hydrogen',
  hitAt: 1_800_000_000_000,
  resetAt: 1_800_000_060_000,
  precision: 'exact',
  state: 'active',
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Phase 4 services', () => {
  it('exports and validates a versioned backup', () => {
    const account = {
      id: 'cat-1',
      nickname: 'Biscuit',
      plan: 'free' as const,
      coat: 'tabby' as const,
      archived: false,
      createdAt: 1_800_000_000_000,
    }
    const backup = makeBackup(
      {
        accounts: [account],
        cooldowns: [cooldown],
        groups: DEFAULT_MODEL_GROUPS,
        presets: DEFAULT_PLAN_PRESETS,
        settings,
      },
      1_800_000_000_000,
    )
    expect(parseBackup(JSON.stringify(backup))).toEqual({
      accounts: [account],
      cooldowns: [cooldown],
      groups: DEFAULT_MODEL_GROUPS,
      presets: DEFAULT_PLAN_PRESETS,
      settings: { ...settings, onboardingComplete: true, haptics: false },
    })
    expect(() => parseBackup('{"version":99}')).toThrow('unsupported version')
  })

  it('creates calendar events and escapes the display text', () => {
    const ics = makeIcs(cooldown, 'Biscuit, awake', 'Ready; now')
    expect(ics).toContain('SUMMARY:Biscuit\\, awake')
    expect(ics).toContain('DESCRIPTION:Ready\\; now')
    expect(ics).toContain('BEGIN:VALARM')
    expect(
      googleCalendarUrl(cooldown, 'Biscuit awake', 'Gemini ready'),
    ).toContain('calendar.google.com/calendar/render')
  })

  it('schedules a browser notification and cancels it when reconciled away', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(cooldown.resetAt - 60_000)
    const notices: Array<{ title: string; body: string }> = []
    class FakeNotification {
      static permission = 'granted'
      constructor(title: string, options?: NotificationOptions) {
        notices.push({ title, body: options?.body ?? '' })
      }
    }
    vi.stubGlobal('Notification', FakeNotification)
    const scheduler = new WebNotificationScheduler()
    const reminder = { cooldown, accountName: 'Biscuit', groupName: 'Gemini' }
    scheduler.schedule(reminder, settings)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(notices).toEqual([
      { title: 'Biscuit woke up!', body: 'Gemini is ready on this account.' },
    ])
    scheduler.reconcileAll([], settings)
  })
})
