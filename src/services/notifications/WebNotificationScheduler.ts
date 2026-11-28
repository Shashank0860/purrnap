import type { Settings } from '../../domain/types'
import type {
  NotificationScheduler,
  PermissionState,
  Reminder,
} from './NotificationScheduler'

export class WebNotificationScheduler implements NotificationScheduler {
  private timers = new Map<string, number>()
  getPermissionState(): PermissionState {
    return 'Notification' in window ? Notification.permission : 'unsupported'
  }
  async requestPermission(): Promise<PermissionState> {
    return this.getPermissionState() === 'unsupported'
      ? 'unsupported'
      : await Notification.requestPermission()
  }
  cancel(id: string): void {
    const timer = this.timers.get(id)
    if (timer !== undefined) window.clearTimeout(timer)
    this.timers.delete(id)
  }
  schedule(reminder: Reminder, settings: Settings): void {
    const { cooldown } = reminder
    this.cancel(cooldown.id)
    if (cooldown.state !== 'active' || this.getPermissionState() !== 'granted')
      return
    const target = this.targetTime(
      cooldown.resetAt - settings.notifyLeadMs,
      settings,
    )
    const delay = target - Date.now()
    if (delay <= 0 || delay > 2_147_000_000) return
    const timer = window.setTimeout(() => {
      this.timers.delete(cooldown.id)
      if (this.getPermissionState() === 'granted')
        new Notification(`${reminder.accountName} woke up!`, {
          body: `${reminder.groupName} is ready on this account.`,
        })
    }, delay)
    this.timers.set(cooldown.id, timer)
  }
  reconcileAll(reminders: Reminder[], settings: Settings): void {
    const live = new Set(
      reminders
        .filter((item) => item.cooldown.state === 'active')
        .map((item) => item.cooldown.id),
    )
    for (const id of this.timers.keys()) if (!live.has(id)) this.cancel(id)
    for (const reminder of reminders) this.schedule(reminder, settings)
  }
  private targetTime(target: number, settings: Settings): number {
    const quiet = settings.quietHours
    if (!quiet || quiet.fromMin === quiet.toMin) return target
    const date = new Date(target)
    const minute = date.getHours() * 60 + date.getMinutes()
    const inside =
      quiet.fromMin < quiet.toMin
        ? minute >= quiet.fromMin && minute < quiet.toMin
        : minute >= quiet.fromMin || minute < quiet.toMin
    if (!inside) return target
    const end = new Date(target)
    end.setHours(Math.floor(quiet.toMin / 60), quiet.toMin % 60, 0, 0)
    if (quiet.fromMin > quiet.toMin && minute >= quiet.fromMin)
      end.setDate(end.getDate() + 1)
    if (end.getTime() <= target) end.setDate(end.getDate() + 1)
    return end.getTime()
  }
}
export const webNotificationScheduler = new WebNotificationScheduler()
