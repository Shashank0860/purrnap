import type { Settings } from '../../domain/types'
import type {
  NotificationScheduler,
  PermissionState,
  Reminder,
} from './NotificationScheduler'
import { latestActiveReminders, notificationTime } from './notificationTime'

export class WebNotificationScheduler implements NotificationScheduler {
  private timers = new Map<string, number>()

  async getPermissionState(): Promise<PermissionState> {
    return 'Notification' in window ? Notification.permission : 'unsupported'
  }

  async requestPermission(): Promise<PermissionState> {
    return (await this.getPermissionState()) === 'unsupported'
      ? 'unsupported'
      : await Notification.requestPermission()
  }

  async getExactAlarmState(): Promise<PermissionState> {
    return 'unsupported'
  }

  async requestExactAlarmPermission(): Promise<PermissionState> {
    return 'unsupported'
  }

  async cancel(id: string): Promise<void> {
    const timer = this.timers.get(id)
    if (timer !== undefined) window.clearTimeout(timer)
    this.timers.delete(id)
  }

  async schedule(reminder: Reminder, settings: Settings): Promise<void> {
    const { cooldown } = reminder
    await this.cancel(cooldown.id)
    if (
      cooldown.state !== 'active' ||
      (await this.getPermissionState()) !== 'granted'
    )
      return
    const target = notificationTime(cooldown, settings, Date.now())
    if (target === undefined) return
    const delay = target - Date.now()
    if (delay <= 0 || delay > 2_147_000_000) return
    const timer = window.setTimeout(() => {
      this.timers.delete(cooldown.id)
      if (Notification.permission === 'granted')
        new Notification(`${reminder.accountName} woke up!`, {
          body: `${reminder.groupName} is ready on this account.`,
          tag: cooldown.id,
        })
    }, delay)
    this.timers.set(cooldown.id, timer)
  }

  async reconcileAll(reminders: Reminder[], settings: Settings): Promise<void> {
    const effectiveReminders = latestActiveReminders(reminders)
    const live = new Set(
      effectiveReminders.map((item) => item.cooldown.id),
    )
    for (const id of [...this.timers.keys()])
      if (!live.has(id)) await this.cancel(id)
    for (const reminder of effectiveReminders)
      await this.schedule(reminder, settings)
  }

  async sendTestNotification(settings: Settings): Promise<void> {
    if ((await this.getPermissionState()) !== 'granted')
      throw new Error('Allow notifications before sending a test reminder.')
    new Notification('Purrnap test meow', {
      body: settings.sound
        ? 'Notifications are ready while this tab is open. Gentle sounds are enabled.'
        : 'Notifications are ready while this tab is open.',
    })
  }
}

export const webNotificationScheduler = new WebNotificationScheduler()
