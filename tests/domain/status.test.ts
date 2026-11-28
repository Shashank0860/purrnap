import { describe, expect, it } from 'vitest'
import { getAccountStatus, getGroupState } from '../../src/domain/status'
import { DEFAULT_MODEL_GROUPS } from '../../src/domain/presets'
import type { Account, Cooldown } from '../../src/domain/types'

const now = new Date(2026, 4, 1, 12, 0).getTime()
const account: Account = {
  id: 'account-1',
  nickname: 'Biscuit',
  plan: 'free',
  coat: 'tabby',
  archived: false,
  createdAt: now,
}

function cooldown(
  id: string,
  modelGroupId: string,
  resetAt: number,
  overrides: Partial<Cooldown> = {},
): Cooldown {
  return {
    id,
    accountId: account.id,
    modelGroupId,
    hitAt: now - 10,
    resetAt,
    precision: 'countdown',
    state: 'active',
    ...overrides,
  }
}

describe('getGroupState', () => {
  it('is ready without a cooldown and when resetAt is now', () => {
    expect(getGroupState([], account.id, 'gemini-4-hydrogen', now)).toEqual({
      state: 'ready',
    })
    expect(
      getGroupState(
        [cooldown('at-now', 'gemini-4-hydrogen', now)],
        account.id,
        'gemini-4-hydrogen',
        now,
      ),
    ).toEqual({ state: 'ready' })
  })

  it('is napping when resetAt is one millisecond after now', () => {
    expect(
      getGroupState(
        [cooldown('one-ms', 'gemini-4-hydrogen', now + 1)],
        account.id,
        'gemini-4-hydrogen',
        now,
      ),
    ).toEqual({
      state: 'napping',
      resetAt: now + 1,
      cooldownId: 'one-ms',
      precision: 'countdown',
    })
  })

  it('ignores a cleared cooldown', () => {
    expect(
      getGroupState(
        [
          cooldown('cleared', 'gemini-4-hydrogen', now + 100, {
            state: 'cleared',
          }),
        ],
        account.id,
        'gemini-4-hydrogen',
        now,
      ),
    ).toEqual({ state: 'ready' })
  })

  it('does not apply cooldowns belonging to another account or model group', () => {
    const unrelated = [
      cooldown('other-account', 'gemini-4-hydrogen', now + 100, {
        accountId: 'account-2',
      }),
      cooldown('other-group', 'gemini-3-8-flash', now + 100),
    ]
    expect(
      getGroupState(unrelated, account.id, 'gemini-4-hydrogen', now),
    ).toEqual({ state: 'ready' })
  })

  it('uses the latest hitAt and breaks hitAt ties by latest resetAt', () => {
    const cooldowns = [
      cooldown('older', 'gemini-4-hydrogen', now + 500, { hitAt: now - 20 }),
      cooldown('latest-hit', 'gemini-4-hydrogen', now + 100, {
        hitAt: now - 10,
      }),
      cooldown('latest-reset', 'gemini-4-hydrogen', now + 200, {
        hitAt: now - 10,
      }),
    ]
    expect(
      getGroupState(cooldowns, account.id, 'gemini-4-hydrogen', now),
    ).toEqual({
      state: 'napping',
      resetAt: now + 200,
      cooldownId: 'latest-reset',
      precision: 'countdown',
    })
  })
})

describe('getAccountStatus', () => {
  it('returns awake, half-awake and napping moods with correct counts and next wake', () => {
    const groups = DEFAULT_MODEL_GROUPS
    const awake = getAccountStatus(account, groups, [], now)
    const halfAwake = getAccountStatus(
      account,
      groups,
      [cooldown('half', groups[0].id, now + 800)],
      now,
    )
    const napping = getAccountStatus(
      account,
      groups,
      [
        cooldown('nap-a', groups[0].id, now + 300),
        cooldown('nap-b', groups[1].id, now + 500),
        cooldown('nap-c', groups[2].id, now + 400),
      ],
      now,
    )

    expect(awake).toMatchObject({ mood: 'awake', readyCount: 3, totalCount: 3 })
    expect(awake.nextWakeAt).toBeUndefined()
    expect(halfAwake).toMatchObject({
      mood: 'half-awake',
      readyCount: 2,
      totalCount: 3,
    })
    expect(halfAwake.nextWakeAt).toBe(now + 800)
    expect(napping).toMatchObject({
      mood: 'napping',
      readyCount: 0,
      totalCount: 3,
    })
    expect(napping.nextWakeAt).toBe(now + 300)
  })

  it('ignores hidden groups and treats an account with no visible groups as awake', () => {
    const hiddenGroups = DEFAULT_MODEL_GROUPS.map((group) => ({
      ...group,
      hidden: true,
    }))
    const status = getAccountStatus(
      account,
      hiddenGroups,
      hiddenGroups.map((group) => cooldown(group.id, group.id, now + 100)),
      now,
    )
    expect(status).toEqual({
      mood: 'awake',
      readyCount: 0,
      totalCount: 0,
      groups: {},
    })
  })

  it('counts visible groups while ignoring a hidden group cooldown', () => {
    const groups = DEFAULT_MODEL_GROUPS.map((group, index) => ({
      ...group,
      hidden: index === 2,
    }))
    const status = getAccountStatus(
      account,
      groups,
      [cooldown('hidden-nap', groups[2].id, now + 100)],
      now,
    )
    expect(status).toMatchObject({
      mood: 'awake',
      readyCount: 2,
      totalCount: 2,
    })
    expect(status.groups).not.toHaveProperty(groups[2].id)
    expect(status.nextWakeAt).toBeUndefined()
  })
})
