import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_MODEL_GROUPS,
  DEFAULT_PLAN_PRESETS,
} from '../../../src/domain/presets'
import type { Account, Cooldown } from '../../../src/domain/types'
import { FakeClock } from '../../../src/services/clock/FakeClock'
import { NapTimeDialog } from '../../../src/features/cooldowns/NapTimeDialog'

const now = new Date(2026, 4, 1, 0, 0, 0).getTime()
const clock = new FakeClock(now)
const account: Account = {
  id: 'biscuit',
  nickname: 'Biscuit',
  plan: 'free',
  coat: 'tabby',
  archived: false,
  createdAt: now,
}

afterEach(() => cleanup())

function renderDialog(
  options: {
    onSave?: (cooldowns: Cooldown[]) => Promise<void>
    accounts?: Account[]
    groups?: typeof DEFAULT_MODEL_GROUPS
    presets?: typeof DEFAULT_PLAN_PRESETS
    editCooldown?: Cooldown
  } = {},
) {
  let id = 0
  const onSave = options.onSave ?? vi.fn(async () => undefined)
  const onClose = vi.fn()
  const onSaved = vi.fn()
  render(
    <NapTimeDialog
      accounts={options.accounts ?? [account]}
      clock={clock}
      createId={() => `nap-generated-${++id}`}
      editCooldown={options.editCooldown}
      groups={options.groups ?? DEFAULT_MODEL_GROUPS}
      onClose={onClose}
      onSaved={onSaved}
      onSave={onSave}
      open
      presets={options.presets ?? DEFAULT_PLAN_PRESETS}
    />,
  )
  return { onSave, onClose, onSaved }
}

describe('NapTimeDialog', () => {
  it('logs a countdown and trims an optional note', async () => {
    const { onSave, onSaved } = renderDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Countdown' }))
    fireEvent.change(screen.getByPlaceholderText('4d 22h, 5h, 30m'), {
      target: { value: '5h' },
    })
    fireEvent.change(screen.getByPlaceholderText('Anything to remember?'), {
      target: { value: '  hit the limit  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Log this nap' }))

    expect(await onSave).toHaveBeenCalledWith([
      expect.objectContaining({
        id: 'nap-generated-1',
        accountId: 'biscuit',
        modelGroupId: 'gemini-4-hydrogen',
        hitAt: now,
        resetAt: now + 5 * 3_600_000,
        precision: 'countdown',
        state: 'active',
        note: 'hit the limit',
      }),
    ])
    expect(onSaved).toHaveBeenCalledWith(1)
  })

  it('parses exact local time and saves exact precision', async () => {
    const { onSave } = renderDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Exact time' }))
    fireEvent.change(screen.getByPlaceholderText('5/21/2026, 5:29:42 PM'), {
      target: { value: '5/21/2026, 5:29:42 PM' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Log this nap' }))

    expect(await onSave).toHaveBeenCalledWith([
      expect.objectContaining({
        resetAt: new Date(2026, 4, 21, 17, 29, 42).getTime(),
        precision: 'exact',
      }),
    ])
  })

  it('estimates from the selected earlier hit time and uses the plan preset', async () => {
    const { onSave } = renderDialog()
    fireEvent.change(screen.getAllByRole('combobox')[1], {
      target: { value: '30m' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Log this nap' }))

    expect(await onSave).toHaveBeenCalledWith([
      expect.objectContaining({
        modelGroupId: 'gemini-4-hydrogen',
        hitAt: now - 30 * 60_000,
        resetAt: now - 30 * 60_000 + 7 * 86_400_000,
        precision: 'estimate',
      }),
    ])
  })

  it('logs all visible model groups as one save operation', async () => {
    const { onSave } = renderDialog()
    fireEvent.click(screen.getByRole('button', { name: 'All models' }))
    fireEvent.click(screen.getByRole('button', { name: 'Log this nap' }))
    expect(await onSave).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ modelGroupId: 'gemini-4-hydrogen' }),
        expect.objectContaining({ modelGroupId: 'gemini-3-8-flash' }),
        expect.objectContaining({ modelGroupId: 'claude-gpt-oss' }),
      ]),
    )
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('shows useful validation for malformed durations and past exact times', () => {
    renderDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Countdown' }))
    fireEvent.change(screen.getByPlaceholderText('4d 22h, 5h, 30m'), {
      target: { value: '1.5h' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Log this nap' }))
    expect(screen.getByRole('alert')).toHaveTextContent('can’t read that time')

    fireEvent.click(screen.getByRole('button', { name: 'Exact time' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText('5/21/2026, 5:29:42 PM'), {
      target: { value: '4/20/2026, 10:00 AM' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Log this nap' }))
    expect(screen.getByRole('alert')).toHaveTextContent('already passed')
  })

  it('reports a missing estimate preset and persistence failures', async () => {
    const onSave = vi.fn(async () => {
      throw new Error('Storage is full')
    })
    renderDialog({ onSave, presets: [] })
    fireEvent.click(screen.getByRole('button', { name: 'Log this nap' }))
    expect(screen.getByRole('alert')).toHaveTextContent('no estimate')

    fireEvent.click(screen.getByRole('button', { name: 'Countdown' }))
    fireEvent.click(screen.getByRole('button', { name: 'Log this nap' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Storage is full',
    )
  })

  it('edits an existing cooldown by ID', async () => {
    const existing: Cooldown = {
      id: 'existing-nap',
      accountId: account.id,
      modelGroupId: 'gemini-4-hydrogen',
      hitAt: now - 60_000,
      resetAt: now + 2 * 3_600_000,
      precision: 'estimate',
      state: 'active',
      note: 'original',
    }
    const { onSave } = renderDialog({ editCooldown: existing })
    fireEvent.change(screen.getByDisplayValue(/5\/1\/2026/), {
      target: { value: '5/2/2026, 10:00 AM' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await onSave).toHaveBeenCalledWith([
      expect.objectContaining({
        id: existing.id,
        precision: 'exact',
        state: 'active',
        note: 'original',
      }),
    ])
  })

  it('can edit a cooldown from an archived account and a retired group', async () => {
    const existing: Cooldown = {
      id: 'archived-nap',
      accountId: account.id,
      modelGroupId: 'gemini-4-hydrogen',
      hitAt: now - 60_000,
      resetAt: now + 2 * 3_600_000,
      precision: 'estimate',
      state: 'active',
    }
    const archivedAccount = { ...account, archived: true }
    const groups = DEFAULT_MODEL_GROUPS.map((group) =>
      group.id === existing.modelGroupId ? { ...group, hidden: true } : group,
    )
    const { onSave } = renderDialog({
      accounts: [archivedAccount],
      editCooldown: existing,
      groups,
    })

    expect(screen.getByRole('option', { name: 'Biscuit (archived)' })).toBeInTheDocument()
    expect(screen.getByLabelText('Gemini 4 Hydrogen (retired)')).toBeChecked()
    fireEvent.change(screen.getByPlaceholderText('5/21/2026, 5:29:42 PM'), {
      target: { value: '5/2/2026, 10:00 AM' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await onSave).toHaveBeenCalledWith([
      expect.objectContaining({
        id: existing.id,
        accountId: archivedAccount.id,
        modelGroupId: existing.modelGroupId,
        precision: 'exact',
      }),
    ])
  })
})
