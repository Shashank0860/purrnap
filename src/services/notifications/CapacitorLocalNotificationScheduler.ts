import { LocalNotifications } from '@capacitor/local-notifications'
import type {
  LocalNotificationSchema,
  LocalNotificationsPlugin,
  PendingLocalNotificationSchema,
} from '@capacitor/local-notifications'
import type { Settings } from '../../domain/types'
import type {
  NotificationScheduler,
  PermissionState,
  Reminder,
} from './NotificationScheduler'
import { latestActiveReminders, notificationTime } from './notificationTime'

export const REMINDER_SOUND_CHANNEL = 'purrnap-reminders-sound'
export const REMINDER_SILENT_CHANNEL = 'purrnap-reminders-silent'
const TEST_NOTIFICATION_ID = 2_147_483_647

type NotificationPort = Pick<
  LocalNotificationsPlugin,
  | 'cancel'
  | 'changeExactNotificationSetting'
  | 'checkExactNotificationSetting'
  | 'checkPermissions'
  | 'createChannel'
  | 'getPending'
  | 'requestPermissions'
  | 'schedule'
>

export function stableNotificationId(cooldownId: string): number {
  let hash = 0x811c9dc5
  for (let index = 0; index < cooldownId.length; index++) {
    hash ^= cooldownId.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  const id = (hash >>> 0) & 0x7fffffff
  return id === TEST_NOTIFICATION_ID || id === 0 ? id - 1 || 1 : id
}

function mapPermission(value: string): PermissionState {
  if (value === 'granted') return 'granted'
  if (value === 'denied') return 'denied'
  return 'default'
}

function pendingTime(notification: PendingLocalNotificationSchema): number | undefined {
  const at: unknown = notification.schedule?.at
  if (at instanceof Date) return at.getTime()
  if (typeof at === 'string' || typeof at === 'number') {
    const parsed = new Date(at).getTime()
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

export class CapacitorLocalNotificationScheduler
  implements NotificationScheduler
{
  private channelSetup?: Promise<void>
  private reconcileQueue = Promise.resolve()
  private idsByCooldown = new Map<string, number>()
  private readonly plugin: NotificationPort

  constructor(plugin: NotificationPort = LocalNotifications) {
    this.plugin = plugin
  }

  async getPermissionState(): Promise<PermissionState> {
    const result = await this.plugin.checkPermissions()
    return mapPermission(result.display)
  }

  async requestPermission(): Promise<PermissionState> {
    if ((await this.getPermissionState()) === 'granted') return 'granted'
    const result = await this.plugin.requestPermissions()
    return mapPermission(result.display)
  }

  async getExactAlarmState(): Promise<PermissionState> {
    const result = await this.plugin.checkExactNotificationSetting()
    return mapPermission(result.exact_alarm)
  }

  async requestExactAlarmPermission(): Promise<PermissionState> {
    const result = await this.plugin.changeExactNotificationSetting()
    return mapPermission(result.exact_alarm)
  }

  async schedule(reminder: Reminder, settings: Settings): Promise<void> {
    const id = stableNotificationId(reminder.cooldown.id)
    this.idsByCooldown.set(reminder.cooldown.id, id)
    await this.ensureChannels()
    const triggerAt = notificationTime(reminder.cooldown, settings, Date.now())
    if (triggerAt === undefined || (await this.getPermissionState()) !== 'granted') {
      await this.cancel(reminder.cooldown.id)
      return
    }
    const exact = (await this.getExactAlarmState()) === 'granted'
    await this.plugin.cancel({ notifications: [{ id }] })
    await this.plugin.schedule({
      notifications: [
        this.toNotification(reminder, settings, id, triggerAt, exact),
      ],
    })
  }

  async cancel(cooldownId: string): Promise<void> {
    const id =
      this.idsByCooldown.get(cooldownId) ?? stableNotificationId(cooldownId)
    await this.plugin.cancel({ notifications: [{ id }] })
    this.idsByCooldown.delete(cooldownId)
  }

  reconcileAll(reminders: Reminder[], settings: Settings): Promise<void> {
    this.reconcileQueue = this.reconcileQueue
      .catch(() => undefined)
      .then(() => this.reconcile(reminders, settings))
    return this.reconcileQueue
  }

  async sendTestNotification(settings: Settings): Promise<void> {
    if ((await this.getPermissionState()) !== 'granted')
      throw new Error(
        'Purrnap cannot send reminders until notifications are allowed.',
      )
    await this.ensureChannels()
    await this.plugin.schedule({
      notifications: [
        {
          id: TEST_NOTIFICATION_ID,
          title: 'Purrnap test meow',
          body: 'Local reminders are ready on this device.',
          channelId: settings.sound
            ? REMINDER_SOUND_CHANNEL
            : REMINDER_SILENT_CHANNEL,
          schedule: { at: new Date(Date.now() + 1_000), allowWhileIdle: true },
          isExactNotification: false,
          smallIcon: 'ic_stat_purrnap',
          autoCancel: true,
        },
      ],
    })
  }

  private async reconcile(reminders: Reminder[], settings: Settings): Promise<void> {
    await this.ensureChannels()
    const effectiveReminders = latestActiveReminders(reminders)
    const ids = new Map<string, number>()
    const used = new Set<number>([TEST_NOTIFICATION_ID])
    for (const reminder of effectiveReminders
      .slice()
      .sort((left, right) => left.cooldown.id.localeCompare(right.cooldown.id))) {
      let id = stableNotificationId(reminder.cooldown.id)
      while (used.has(id)) id = id === 0x7ffffffe ? 1 : id + 1
      used.add(id)
      ids.set(reminder.cooldown.id, id)
    }
    this.idsByCooldown = ids

    const pending = (await this.plugin.getPending()).notifications
    const permission = await this.getPermissionState()
    const exact =
      permission === 'granted' &&
      (await this.getExactAlarmState()) === 'granted'
    const now = Date.now()
    const desired = new Map<number, LocalNotificationSchema>()
    if (permission === 'granted') {
      for (const reminder of effectiveReminders) {
        const id = ids.get(reminder.cooldown.id)
        const triggerAt = notificationTime(reminder.cooldown, settings, now)
        if (id === undefined || triggerAt === undefined) continue
        desired.set(
          id,
          this.toNotification(reminder, settings, id, triggerAt, exact),
        )
      }
    }

    const pendingById = new Map(pending.map((item) => [item.id, item]))
    const cancelIds: number[] = []
    const scheduleItems: LocalNotificationSchema[] = []
    for (const item of pending) {
      if (item.id === TEST_NOTIFICATION_ID) continue
      const expected = desired.get(item.id)
      if (!expected || !this.matches(item, expected)) cancelIds.push(item.id)
    }
    if (cancelIds.length)
      await this.plugin.cancel({ notifications: cancelIds.map((id) => ({ id })) })

    for (const [id, notification] of desired) {
      if (!pendingById.has(id) || cancelIds.includes(id))
        scheduleItems.push(notification)
    }
    if (scheduleItems.length)
      await this.plugin.schedule({ notifications: scheduleItems })
  }

  private async ensureChannels(): Promise<void> {
    this.channelSetup ??= Promise.all([
      this.plugin.createChannel({
        id: REMINDER_SOUND_CHANNEL,
        name: 'Reset reminders with sound',
        description: 'A gentle chime when a model limit resets.',
        importance: 3,
        sound: 'purrnap_meow.wav',
        vibration: false,
      }),
      this.plugin.createChannel({
        id: REMINDER_SILENT_CHANNEL,
        name: 'Silent reset reminders',
        description: 'Quiet reminders when a model limit resets.',
        importance: 3,
        vibration: false,
      }),
    ]).then(() => undefined)
    await this.channelSetup
  }

  private toNotification(
    reminder: Reminder,
    settings: Settings,
    id: number,
    triggerAt: number,
    exact: boolean,
  ): LocalNotificationSchema {
    const channelId = settings.sound
      ? REMINDER_SOUND_CHANNEL
      : REMINDER_SILENT_CHANNEL
    return {
      id,
      title: `${reminder.accountName} woke up!`,
      body: `${reminder.groupName} is ready on this account.`,
      channelId,
      schedule: { at: new Date(triggerAt), allowWhileIdle: true },
      isExactNotification: exact,
      smallIcon: 'ic_stat_purrnap',
      autoCancel: true,
      extra: { cooldownId: reminder.cooldown.id, channelId, exact },
    }
  }

  private matches(
    pending: PendingLocalNotificationSchema,
    expected: LocalNotificationSchema,
  ): boolean {
    return (
      pending.title === expected.title &&
      pending.body === expected.body &&
      pendingTime(pending) === expected.schedule?.at?.getTime() &&
      pending.extra?.cooldownId === expected.extra?.cooldownId &&
      pending.extra?.channelId === expected.extra?.channelId &&
      pending.extra?.exact === expected.extra?.exact
    )
  }
}
