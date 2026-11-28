import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AccountCard } from '../../src/components/AccountCard'
import type { Account, ModelGroup } from '../../src/domain/types'
import type { AccountStatus } from '../../src/domain/status'

const account: Account = {
  id: 'biscuit',
  nickname: 'Biscuit',
  emailLabel: 'biscuit@example.test',
  plan: 'pro',
  coat: 'tabby',
  archived: false,
  createdAt: 1_777_000_000_000,
}

const groups: ModelGroup[] = [
  { id: 'gemini', name: 'Gemini', models: [], sortOrder: 0, hidden: false },
  { id: 'retired', name: 'Retired', models: [], sortOrder: 1, hidden: true },
]

const status: AccountStatus = {
  mood: 'awake',
  readyCount: 1,
  totalCount: 1,
  groups: { gemini: { state: 'ready' } },
}

describe('AccountCard', () => {
  afterEach(() => cleanup())

  it('shows the cat, account details, status, and visible model chips', () => {
    render(
      <AccountCard
        account={account}
        groups={groups}
        onArchive={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
        status={status}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Biscuit' })).toBeInTheDocument()
    expect(screen.getByText('Pro')).toBeInTheDocument()
    expect(screen.getByText('biscuit@example.test')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /tabby cat/ })).toBeInTheDocument()
    expect(screen.getByText('Gemini')).toBeInTheDocument()
    expect(screen.getByText('Ready')).toBeInTheDocument()
    expect(screen.queryByText(/Retired/)).not.toBeInTheDocument()
  })

  it('offers edit, archive and delete actions', () => {
    const onEdit = vi.fn()
    const onArchive = vi.fn()
    const onDelete = vi.fn()
    render(
      <AccountCard
        account={account}
        groups={groups}
        onArchive={onArchive}
        onDelete={onDelete}
        onEdit={onEdit}
        status={status}
      />,
    )

    const card = screen
      .getByRole('heading', { name: 'Biscuit' })
      .closest('article')!
    const actions = within(card)
    fireEvent.click(actions.getByText('⋯'))
    fireEvent.click(actions.getByRole('button', { name: 'Edit' }))
    fireEvent.click(actions.getByRole('button', { name: 'Archive' }))
    fireEvent.click(actions.getByRole('button', { name: 'Delete' }))
    expect(onEdit).toHaveBeenCalledWith(account)
    expect(onArchive).toHaveBeenCalledWith(account)
    expect(onDelete).toHaveBeenCalledWith(account)
  })
})
