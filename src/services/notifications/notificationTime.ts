import type { Cooldown, Settings } from '../../domain/types'
import type { Reminder } from './NotificationScheduler'

export function latestActiveReminders(reminders: Reminder[]): Reminder[] {
  const latestByGroup = new Map<string, Reminder>()
  for (const reminder of reminders) {
    const { cooldown } = reminder
    if (cooldown.state !== 'active') continue
    const key = JSON.stringify([cooldown.accountId, cooldown.modelGroupId])
    const current = latestByGroup.get(key)?.cooldown
    if (
      !current ||
      cooldown.hitAt > current.hitAt ||
      (cooldown.hitAt === current.hitAt && cooldown.resetAt > current.resetAt)
    ) {
      latestByGroup.set(key, reminder)
    }
  }
  return [...latestByGroup.values()]
}

export function notificationTime(
  cooldown: Cooldown,
  settings: Settings,
  now: number,
): number | undefined {
  if (cooldown.state !== 'active') return undefined

  const target = cooldown.resetAt - settings.notifyLeadMs
  const quiet = settings.quietHours
  if (!quiet || quiet.fromMin === quiet.toMin) {
    return target > now ? target : undefined
  }

  const date = new Date(target)
  const minute = date.getHours() * 60 + date.getMinutes()
  const inside =
    quiet.fromMin < quiet.toMin
      ? minute >= quiet.fromMin && minute < quiet.toMin
      : minute >= quiet.fromMin || minute < quiet.toMin
  if (!inside) return target > now ? target : undefined

  const end = new Date(target)
  end.setHours(Math.floor(quiet.toMin / 60), quiet.toMin % 60, 0, 0)
  if (quiet.fromMin > quiet.toMin && minute >= quiet.fromMin)
    end.setDate(end.getDate() + 1)
  if (end.getTime() <= target) end.setDate(end.getDate() + 1)

  const adjusted = end.getTime()
  return adjusted > now ? adjusted : undefined
}
