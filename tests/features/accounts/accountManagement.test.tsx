import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AccountDialog } from '../../../src/features/accounts/AccountDialog'
import type { Account } from '../../../src/domain/types'
import { FakeClock } from '../../../src/services/clock/FakeClock'

const existingAccount: Account = {
  id: 'biscuit',
  nickname: 'Biscuit',
  emailLabel: 'old@example.test',
  plan: 'free',
  coat: 'tabby',
  archived: true,
  createdAt: 1_777_000_000_000,
}

afterEach(() => {
  cleanup()
})

describe('account management dialog', () => {
  it('validates a nickname after trimming whitespace', async () => {
    const onSave = vi.fn(async () => undefined)
    render(<AccountDialog open onClose={vi.fn()} onSave={onSave} />)
    fireEvent.change(screen.getByLabelText(/Nickname/), {
      target: { value: '   ' },
    })
    fireEvent.submit(screen.getByRole('dialog').querySelector('form')!)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Give your cat a nickname first.',
    )
    expect(onSave).not.toHaveBeenCalled()
  })

  it('trims fields and creates an account with the application clock and an external ID', async () => {
    const onSave = vi.fn(async () => undefined)
    render(
      <AccountDialog
        clock={new FakeClock(1_800_000_000_000)}
        createId={() => 'generated-account-id'}
        onClose={vi.fn()}
        onSave={onSave}
        open
      />,
    )
    fireEvent.change(screen.getByLabelText(/Nickname/), {
      target: { value: '  Mochi  ' },
    })
    fireEvent.change(screen.getByLabelText(/Email label/), {
      target: { value: '  mochi@example.test  ' },
    })
    fireEvent.change(screen.getByLabelText('Plan'), {
      target: { value: 'pro' },
    })
    fireEvent.change(screen.getByLabelText('Coat'), {
      target: { value: 'calico' },
    })
    fireEvent.submit(screen.getByRole('dialog').querySelector('form')!)

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        id: 'generated-account-id',
        nickname: 'Mochi',
        emailLabel: 'mochi@example.test',
        plan: 'pro',
        coat: 'calico',
        archived: false,
        createdAt: 1_800_000_000_000,
      }),
    )
  })

  it('edits an existing account without changing its ID, createdAt or archived state', async () => {
    const onSave = vi.fn(async () => undefined)
    render(
      <AccountDialog
        account={existingAccount}
        createId={() => 'must-not-be-used'}
        onClose={vi.fn()}
        onSave={onSave}
        open
      />,
    )
    fireEvent.change(screen.getByLabelText(/Nickname/), {
      target: { value: 'Biscuit Bear' },
    })
    fireEvent.change(screen.getByLabelText('Plan'), {
      target: { value: 'ultra' },
    })
    fireEvent.submit(screen.getByRole('dialog').querySelector('form')!)

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        ...existingAccount,
        nickname: 'Biscuit Bear',
        plan: 'ultra',
      }),
    )
  })

  it('keeps the dialog open and shows persistence failures', async () => {
    const onSave = vi.fn(async () => {
      throw new Error('Disk is full')
    })
    render(<AccountDialog open onClose={vi.fn()} onSave={onSave} />)
    fireEvent.change(screen.getByLabelText(/Nickname/), {
      target: { value: 'Mochi' },
    })
    fireEvent.submit(screen.getByRole('dialog').querySelector('form')!)

    expect(await screen.findByRole('alert')).toHaveTextContent('Disk is full')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
