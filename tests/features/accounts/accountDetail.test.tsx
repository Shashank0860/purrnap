import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AccountDetailScreen } from '../../../src/features/accounts/AccountDetailScreen'
import type { Account, Cooldown, ModelGroup } from '../../../src/domain/types'
import { appStore } from '../../../src/store/appStore'

const account: Account = {
  id: 'account-biscuit',
  nickname: 'Biscuit',
  plan: 'free',
  coat: 'tabby',
  archived: false,
  createdAt: 1,
}
const group: ModelGroup = {
  id: 'gemini',
  name: 'Gemini',
  models: ['Gemini'],
  sortOrder: 0,
  hidden: false,
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  appStore.setState({ accounts: [], cooldowns: [], modelGroups: [], planPresets: [] })
})

describe('AccountDetailScreen', () => {
  it('updates account status at the next reset without ticking the whole screen', async () => {
    const now = new Date(2026, 4, 21, 12).getTime()
    vi.useFakeTimers()
    vi.setSystemTime(now)
    const cooldown: Cooldown = {
      id: 'nap-1',
      accountId: account.id,
      modelGroupId: group.id,
      hitAt: now - 60_000,
      resetAt: now + 1_000,
      precision: 'countdown',
      state: 'active',
    }
    appStore.setState({
      accounts: [account],
      cooldowns: [cooldown],
      modelGroups: [group],
      planPresets: [],
    })

    render(<AccountDetailScreen accountId={account.id} onBack={vi.fn()} />)
    expect(screen.getByText(/^Reset /)).toBeInTheDocument()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })

    expect(screen.getByText('Awake, go!')).toBeInTheDocument()
    expect(screen.getAllByText('Ready now').length).toBeGreaterThan(0)
  })
})
