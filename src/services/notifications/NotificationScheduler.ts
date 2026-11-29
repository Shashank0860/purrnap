import type { Cooldown, Settings } from '../../domain/types'

export type PermissionState =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported'

export interface Reminder {
  cooldown: Cooldown
  accountName: string
  groupName: string
}

export interface NotificationScheduler {
  getPermissionState(): Promise<PermissionState>
  requestPermission(): Promise<PermissionState>
  getExactAlarmState(): Promise<PermissionState>
  requestExactAlarmPermission(): Promise<PermissionState>
  schedule(reminder: Reminder, settings: Settings): Promise<void>
  cancel(cooldownId: string): Promise<void>
  reconcileAll(reminders: Reminder[], settings: Settings): Promise<void>
  sendTestNotification(settings: Settings): Promise<void>
}
