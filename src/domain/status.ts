import type { Account, Cooldown, ModelGroup, Precision } from './types'

export type GroupState =
  | { state: 'ready' }
  | {
      state: 'napping'
      resetAt: number
      cooldownId: string
      precision: Precision
    }

export interface AccountStatus {
  mood: 'awake' | 'half-awake' | 'napping'
  readyCount: number
  totalCount: number
  nextWakeAt?: number
  groups: Record<string, GroupState>
}

export function getGroupState(
  cooldowns: Cooldown[],
  accountId: string,
  modelGroupId: string,
  now: number,
): GroupState {
  const applicable = cooldowns
    .filter(
      (cooldown) =>
        cooldown.state === 'active' &&
        cooldown.accountId === accountId &&
        cooldown.modelGroupId === modelGroupId,
    )
    .sort(
      (left, right) => left.hitAt - right.hitAt || left.resetAt - right.resetAt,
    )
  const latest = applicable.at(-1)

  if (!latest || now >= latest.resetAt) return { state: 'ready' }
  return {
    state: 'napping',
    resetAt: latest.resetAt,
    cooldownId: latest.id,
    precision: latest.precision,
  }
}

export function getAccountStatus(
  account: Account,
  groups: ModelGroup[],
  cooldowns: Cooldown[],
  now: number,
): AccountStatus {
  const visibleGroups = groups.filter((group) => !group.hidden)
  const groupStates: Record<string, GroupState> = {}
  let readyCount = 0
  let nextWakeAt: number | undefined

  for (const group of visibleGroups) {
    const state = getGroupState(cooldowns, account.id, group.id, now)
    groupStates[group.id] = state
    if (state.state === 'ready') {
      readyCount += 1
    } else if (nextWakeAt === undefined || state.resetAt < nextWakeAt) {
      nextWakeAt = state.resetAt
    }
  }

  const totalCount = visibleGroups.length
  const mood =
    readyCount === totalCount
      ? 'awake'
      : readyCount === 0
        ? 'napping'
        : 'half-awake'

  const status: AccountStatus = {
    mood,
    readyCount,
    totalCount,
    groups: groupStates,
  }
  if (nextWakeAt !== undefined) status.nextWakeAt = nextWakeAt
  return status
}
