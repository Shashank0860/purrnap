import { CapacitorLocalNotificationScheduler } from './CapacitorLocalNotificationScheduler'
import type { NotificationScheduler } from './NotificationScheduler'
import { webNotificationScheduler } from './WebNotificationScheduler'
import { isNativeApp } from '../platform/capacitorRuntime'

export const notificationScheduler: NotificationScheduler = isNativeApp()
  ? new CapacitorLocalNotificationScheduler()
  : webNotificationScheduler
