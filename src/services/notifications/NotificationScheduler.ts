import type { Cooldown, Settings } from '../../domain/types'
export type PermissionState = 'granted' | 'denied' | 'default' | 'unsupported'
export interface Reminder {
  cooldown: Cooldown
  accountName: string
  groupName: string
}
export interface NotificationScheduler {
  requestPermission(): Promise<PermissionState>
  getPermissionState(): PermissionState
  schedule(reminder: Reminder, settings: Settings): void
  cancel(cooldownId: string): void
  reconcileAll(reminders: Reminder[], settings: Settings): void
}
