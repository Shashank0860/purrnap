import type { Account, Cooldown, ModelGroup } from '../../domain/types'
import type { Reminder } from './NotificationScheduler'
import { latestActiveReminders } from './notificationTime'

export function getScheduledReminders(
  accounts: Account[],
  groups: ModelGroup[],
  cooldowns: Cooldown[],
): Reminder[] {
  const activeAccounts = new Map(
    accounts
      .filter((account) => !account.archived)
      .map((account) => [account.id, account]),
  )
  const visibleGroups = new Map(
    groups.filter((group) => !group.hidden).map((group) => [group.id, group]),
  )
  const reminders = cooldowns.flatMap((cooldown) => {
    const account = activeAccounts.get(cooldown.accountId)
    const group = visibleGroups.get(cooldown.modelGroupId)
    return account && group
      ? [{ cooldown, accountName: account.nickname, groupName: group.name }]
      : []
  })
  return latestActiveReminders(reminders)
}
