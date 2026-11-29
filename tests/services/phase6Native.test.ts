import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LocalNotificationsPlugin } from '@capacitor/local-notifications'
import type { Cooldown, Settings } from '../../src/domain/types'
import {
  CapacitorLocalNotificationScheduler,
  REMINDER_SILENT_CHANNEL,
} from '../../src/services/notifications/CapacitorLocalNotificationScheduler'
import {
  latestActiveReminders,
  notificationTime,
} from '../../src/services/notifications/notificationTime'

const now = new Date(2026, 4, 21, 12).getTime()
const cooldown: Cooldown = {
  id: 'nap-1',
  accountId: 'account-1',
  modelGroupId: 'group-1',
  hitAt: now - 60_000,
  resetAt: now + 60_000,
  precision: 'exact',
  state: 'active',
}
const settings: Settings = {
  theme: 'system',
  sound: false,
  notifyLeadMs: 0,
}

afterEach(() => {
  vi.useRealTimers()
})

describe('Phase 6 native notifications', () => {
  it('selects the latest cooldown per account and model group', () => {
    const reminder = (id: string, hitAt: number, resetAt: number) => ({
      cooldown: {
        ...cooldown,
        id,
        hitAt,
        resetAt,
      },
      accountName: 'Mochi',
      groupName: 'Gemini',
    })
    const winners = latestActiveReminders([
      reminder('older', now - 30, now + 300),
      reminder('latest-hit', now - 10, now + 100),
      reminder('latest-reset-tie', now - 10, now + 200),
      {
        ...reminder('cleared', now, now + 500),
        cooldown: { ...cooldown, id: 'cleared', hitAt: now, state: 'cleared' },
      },
      {
        ...reminder('other-group', now - 10, now + 100),
        cooldown: { ...cooldown, id: 'other-group', modelGroupId: 'group-2' },
      },
    ])

    expect(winners.map((item) => item.cooldown.id)).toEqual([
      'latest-reset-tie',
      'other-group',
    ])
  })

  it('uses reset time minus the selected lead time and ignores inactive or past reminders', () => {
    const at = new Date(2026, 4, 21, 12).getTime()
    expect(
      notificationTime(cooldown, { ...settings, notifyLeadMs: 30_000 }, at),
    ).toBe(at + 30_000)
    expect(
      notificationTime({ ...cooldown, state: 'cleared' }, settings, at),
    ).toBeUndefined()
    expect(
      notificationTime({ ...cooldown, resetAt: at }, settings, at),
    ).toBeUndefined()
  })

  it('defers a quiet-hour reminder until quiet hours end', () => {
    const at = new Date(2026, 4, 21, 23).getTime()
    const reminder = { ...cooldown, resetAt: at + 30 * 60_000 }
    expect(
      notificationTime(
        reminder,
        { ...settings, quietHours: { fromMin: 22 * 60, toMin: 7 * 60 } },
        at,
      ),
    ).toBe(new Date(2026, 4, 22, 7).getTime())
  })

  it('reconciles native reminders without duplicates and falls back from exact alarms', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(now)
    let pending: Array<{
      id: number
      title: string
      body: string
      schedule?: { at?: Date }
      extra?: Record<string, unknown>
    }> = []
    const scheduled: Array<{
      id: number
      isExactNotification?: boolean
      schedule?: { at?: Date }
      extra?: Record<string, unknown>
    }> = []
    const plugin = {
      checkPermissions: vi.fn(async () => ({ display: 'granted' as const })),
      requestPermissions: vi.fn(async () => ({ display: 'granted' as const })),
      checkExactNotificationSetting: vi.fn(async () => ({ exact_alarm: 'denied' as const })),
      changeExactNotificationSetting: vi.fn(async () => ({ exact_alarm: 'denied' as const })),
      createChannel: vi.fn(async () => undefined),
      getPending: vi.fn(async () => ({ notifications: pending })),
      cancel: vi.fn(async ({ notifications }: { notifications: Array<{ id: number }> }) => {
        const ids = new Set(notifications.map((item) => item.id))
        pending = pending.filter((item) => !ids.has(item.id))
      }),
      schedule: vi.fn(async ({ notifications }: { notifications: Array<{ id: number; title: string; body: string; schedule?: { at?: Date }; extra?: Record<string, unknown>; isExactNotification?: boolean }> }) => {
        for (const item of notifications) {
          scheduled.push(item)
          pending.push(item)
        }
      }),
    } as unknown as LocalNotificationsPlugin
    const scheduler = new CapacitorLocalNotificationScheduler(plugin)
    const olderReminder = {
      cooldown: {
        ...cooldown,
        id: 'older-nap',
        hitAt: now - 120_000,
        resetAt: now + 180_000,
      },
      accountName: 'Mochi',
      groupName: 'Gemini',
    }
    const reminders = [
      olderReminder,
      { cooldown, accountName: 'Mochi', groupName: 'Gemini' },
    ]

    await scheduler.reconcileAll(reminders, settings)
    await scheduler.reconcileAll(reminders, settings)

    expect(scheduled).toHaveLength(1)
    expect(scheduled[0].isExactNotification).toBe(false)
    expect(scheduled[0].schedule?.at?.getTime()).toBe(cooldown.resetAt)
    expect(scheduled[0].extra?.cooldownId).toBe(cooldown.id)
    expect(scheduled[0].extra?.channelId).toBe(REMINDER_SILENT_CHANNEL)
    expect(plugin.createChannel).toHaveBeenCalledTimes(2)

    await scheduler.reconcileAll([], settings)
    expect(plugin.cancel).toHaveBeenCalledWith({
      notifications: [{ id: scheduled[0].id }],
    })
  })

  it('does not schedule native reminders when notification permission is denied', async () => {
    const plugin = {
      checkPermissions: vi.fn(async () => ({ display: 'denied' as const })),
      requestPermissions: vi.fn(async () => ({ display: 'denied' as const })),
      checkExactNotificationSetting: vi.fn(async () => ({ exact_alarm: 'denied' as const })),
      changeExactNotificationSetting: vi.fn(async () => ({ exact_alarm: 'denied' as const })),
      createChannel: vi.fn(async () => undefined),
      getPending: vi.fn(async () => ({ notifications: [] })),
      cancel: vi.fn(async () => undefined),
      schedule: vi.fn(async () => undefined),
    } as unknown as LocalNotificationsPlugin
    const scheduler = new CapacitorLocalNotificationScheduler(plugin)

    await scheduler.reconcileAll(
      [{ cooldown, accountName: 'Mochi', groupName: 'Gemini' }],
      settings,
    )

    expect(plugin.schedule).not.toHaveBeenCalled()
  })
})
