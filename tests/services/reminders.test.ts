import { describe, expect, it } from 'vitest'
import type { Account, Cooldown, ModelGroup } from '../../src/domain/types'
import { getScheduledReminders } from '../../src/services/notifications/reminders'

const account: Account = {
  id: 'account-biscuit',
  nickname: 'Biscuit',
  plan: 'free',
  coat: 'tabby',
  archived: false,
  createdAt: 1,
}
const visibleGroup: ModelGroup = {
  id: 'gemini',
  name: 'Gemini',
  models: ['Gemini'],
  sortOrder: 0,
  hidden: false,
}
const hiddenGroup: ModelGroup = {
  ...visibleGroup,
  id: 'retired',
  name: 'Retired model',
  hidden: true,
}

function cooldown(
  id: string,
  overrides: Partial<Cooldown> = {},
): Cooldown {
  return {
    id,
    accountId: account.id,
    modelGroupId: visibleGroup.id,
    hitAt: 10,
    resetAt: 100,
    precision: 'exact',
    state: 'active',
    ...overrides,
  }
}

describe('getScheduledReminders', () => {
  it('ignores archived accounts, hidden groups and cleared cooldowns, selecting the latest active cooldown', () => {
    const archived = { ...account, id: 'archived', archived: true }
    const reminders = getScheduledReminders(
      [account, archived],
      [visibleGroup, hiddenGroup],
      [
        cooldown('older'),
        cooldown('latest', { hitAt: 20, resetAt: 200 }),
        cooldown('cleared', { state: 'cleared', hitAt: 30 }),
        cooldown('retired', { modelGroupId: hiddenGroup.id }),
        cooldown('archived', { accountId: archived.id }),
      ],
    )

    expect(reminders).toEqual([
      {
        cooldown: cooldown('latest', { hitAt: 20, resetAt: 200 }),
        accountName: 'Biscuit',
        groupName: 'Gemini',
      },
    ])
  })
})
