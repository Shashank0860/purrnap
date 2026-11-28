import { getAccountStatus, type AccountStatus, type GroupState } from './status'
import type { Account, Cooldown, ModelGroup } from './types'

export interface AccountRow {
  account: Account
  status: AccountStatus
  readyForNeed?: boolean
  needResetAt?: number
}

function compareNickname(left: Account, right: Account): number {
  return left.nickname.localeCompare(right.nickname, undefined, {
    sensitivity: 'base',
  })
}

function nextWakeOrder(left: AccountRow, right: AccountRow): number {
  return (
    (left.status.nextWakeAt ?? Number.POSITIVE_INFINITY) -
    (right.status.nextWakeAt ?? Number.POSITIVE_INFINITY)
  )
}

function moodOrder(mood: AccountStatus['mood']): number {
  return mood === 'awake' ? 0 : mood === 'half-awake' ? 1 : 2
}

function needGroupState(status: AccountStatus, groupId: string): GroupState {
  return status.groups[groupId] ?? { state: 'ready' }
}

export function sortAccounts(
  accounts: Account[],
  groups: ModelGroup[],
  cooldowns: Cooldown[],
  now: number,
  options?: { needGroupId?: string },
): AccountRow[] {
  const rows = accounts
    .filter((account) => !account.archived)
    .map((account): AccountRow => ({
      account,
      status: getAccountStatus(account, groups, cooldowns, now),
    }))

  const needGroup = options?.needGroupId
    ? groups.find((group) => group.id === options.needGroupId && !group.hidden)
    : undefined

  if (!needGroup) {
    return rows.sort((left, right) => {
      const moodDifference =
        moodOrder(left.status.mood) - moodOrder(right.status.mood)
      if (moodDifference !== 0) return moodDifference
      if (left.status.mood !== 'awake') {
        const wakeDifference = nextWakeOrder(left, right)
        if (wakeDifference !== 0) return wakeDifference
      }
      return compareNickname(left.account, right.account)
    })
  }

  for (const row of rows) {
    const needState = needGroupState(row.status, needGroup.id)
    row.readyForNeed = needState.state === 'ready'
    if (needState.state === 'napping') row.needResetAt = needState.resetAt
  }

  return rows.sort((left, right) => {
    if (left.readyForNeed !== right.readyForNeed)
      return left.readyForNeed ? -1 : 1
    if (left.readyForNeed) {
      const readyCountDifference =
        right.status.readyCount - left.status.readyCount
      return (
        readyCountDifference || compareNickname(left.account, right.account)
      )
    }
    const resetDifference =
      (left.needResetAt ?? Number.POSITIVE_INFINITY) -
      (right.needResetAt ?? Number.POSITIVE_INFINITY)
    return resetDifference || compareNickname(left.account, right.account)
  })
}
