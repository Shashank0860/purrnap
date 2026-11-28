import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/app/App'
import { HomeScreen } from '../../src/app/HomeScreen'
import { SettingsScreen } from '../../src/features/settings/SettingsScreen'
import { DEFAULT_MODEL_GROUPS } from '../../src/domain/presets'
import type { Account, Cooldown } from '../../src/domain/types'
import { FakeClock } from '../../src/services/clock/FakeClock'
import { appStore } from '../../src/store/appStore'
import { dexieStorage } from '../../src/services/storage/DexieStorage'
import {
  PurrcatDatabase,
  PURRCAT_DATABASE_NAME,
  DEFAULT_SETTINGS,
} from '../../src/services/storage/PurrcatDatabase'

function account(id: string, nickname: string, archived = false): Account {
  return {
    id,
    nickname,
    plan: 'free',
    coat: 'tabby',
    archived,
    createdAt: 1_777_000_000_000,
  }
}

function setHomeState(accounts: Account[], cooldowns: Cooldown[] = []) {
  appStore.setState({
    accounts,
    cooldowns,
    modelGroups: DEFAULT_MODEL_GROUPS,
    planPresets: [],
    settings: DEFAULT_SETTINGS,
    isLoading: false,
    initialized: true,
    error: null,
  })
}

async function clearApplicationDatabase() {
  dexieStorage.close()
  const database = new PurrcatDatabase(PURRCAT_DATABASE_NAME)
  await database.delete()
  database.close()
  appStore.setState({
    accounts: [],
    cooldowns: [],
    modelGroups: [],
    planPresets: [],
    settings: null,
    isLoading: false,
    initialized: false,
    error: null,
  })
  document.documentElement.removeAttribute('data-theme')
}

beforeEach(async () => {
  await clearApplicationDatabase()
})

afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
  await clearApplicationDatabase()
})

describe('Home screen', () => {
  it('shows the requested empty state and adopt action', () => {
    setHomeState([])
    render(<HomeScreen />)
    expect(
      screen.getByText('No cats yet. Adopt your first account.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Adopt a cat' }),
    ).toBeInTheDocument()
  })

  it('shows accounts in domain sorting order and derives their status', () => {
    setHomeState([account('z', 'Zelda'), account('a', 'Almond')])
    render(<HomeScreen />)

    const headings = screen
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)
    expect(headings).toEqual(['Almond', 'Zelda'])
    expect(screen.getAllByText('Awake, go!')).toHaveLength(2)
    expect(screen.getAllByText('Gemini 4 Hydrogen')).toHaveLength(3)
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('filters and sorts accounts for the selected model group', () => {
    const first = account('first', 'Biscuit')
    const second = account('second', 'Muffin')
    const napping: Cooldown[] = [
      ...DEFAULT_MODEL_GROUPS.map((group, index) => ({
        id: `second-${index}`,
        accountId: second.id,
        modelGroupId: group.id,
        hitAt: 1_800_000_000_000,
        resetAt: 1_900_000_000_000,
        precision: 'exact' as const,
        state: 'active' as const,
      })),
      ...DEFAULT_MODEL_GROUPS.slice(1).map((group, index) => ({
        id: `first-${index}`,
        accountId: first.id,
        modelGroupId: group.id,
        hitAt: 1_800_000_000_000,
        resetAt: 1_900_000_000_000,
        precision: 'exact' as const,
        state: 'active' as const,
      })),
    ]
    setHomeState([second, first], napping)
    render(<HomeScreen clock={new FakeClock(1_800_000_000_000)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Gemini 4 Hydrogen' }))

    const cardNames = screen
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)
    expect(cardNames).toEqual(['Biscuit', 'Muffin'])
    expect(screen.getByText(/Switch to Biscuit/)).toBeInTheDocument()
  })

  it('updates account status at reset and shows the just-woke cat for three seconds', () => {
    vi.useFakeTimers()
    const clock = new FakeClock(10_000)
    const saved = account('sleepy', 'Biscuit')
    const cooldowns: Cooldown[] = DEFAULT_MODEL_GROUPS.map((group) => ({
      id: `nap-${group.id}`,
      accountId: saved.id,
      modelGroupId: group.id,
      hitAt: 9_000,
      resetAt: 11_000,
      precision: 'countdown',
      state: 'active',
    }))
    setHomeState([saved], cooldowns)
    render(<HomeScreen clock={clock} />)

    expect(screen.getByRole('img')).toHaveAttribute('data-state', 'napping')
    act(() => {
      clock.advance(1_000)
      vi.advanceTimersByTime(1_000)
    })
    expect(screen.getByRole('img')).toHaveAttribute('data-state', 'just-woke')
    expect(screen.getByText('Awake, go!')).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(3_000))
    expect(screen.getByRole('img')).toHaveAttribute('data-state', 'awake')
  })

  it('adopts a cat from the empty state and persists it before showing the card', async () => {
    await dexieStorage.initialize()
    setHomeState([])
    render(<HomeScreen />)
    fireEvent.click(screen.getAllByRole('button', { name: /Adopt a cat/ })[0])
    fireEvent.change(screen.getByLabelText(/Nickname/), {
      target: { value: '  Mochi  ' },
    })
    fireEvent.change(screen.getByLabelText(/Email label/), {
      target: { value: 'mochi@example.test' },
    })
    fireEvent.change(screen.getByLabelText('Coat'), {
      target: { value: 'calico' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Adopt this cat' }))

    expect(
      await screen.findByRole('heading', { name: 'Mochi' }),
    ).toBeInTheDocument()
    const [saved] = await dexieStorage.getAllAccounts()
    expect(saved).toMatchObject({
      nickname: 'Mochi',
      emailLabel: 'mochi@example.test',
      coat: 'calico',
    })
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument()
  })

  it('hides archived accounts from the café cards but keeps them recoverable', () => {
    setHomeState([
      account('awake', 'Biscuit'),
      account('archived', 'Old Friend', true),
    ])
    render(<HomeScreen />)

    expect(screen.getByRole('heading', { name: 'Biscuit' })).toBeInTheDocument()
    expect(screen.getByText('Archived cats (1)')).toBeInTheDocument()
    const archivedSection = screen
      .getByText('Archived cats (1)')
      .closest('details')!
    expect(
      within(archivedSection).getByRole('heading', { name: 'Old Friend' }),
    ).toBeInTheDocument()
  })

  it('archives and restores an account through the card action menu', async () => {
    await dexieStorage.initialize()
    const saved = account('biscuit', 'Biscuit')
    await dexieStorage.createAccount(saved)
    setHomeState([saved])
    render(<HomeScreen />)

    fireEvent.click(
      within(
        screen.getByRole('heading', { name: 'Biscuit' }).closest('article')!,
      ).getByText('⋯'),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }))
    await waitFor(() =>
      expect(screen.getByText('Archived cats (1)')).toBeInTheDocument(),
    )
    expect((await dexieStorage.getAccountById(saved.id))?.archived).toBe(true)

    const archivedSection = screen
      .getByText('Archived cats (1)')
      .closest('details')!
    fireEvent.click(within(archivedSection).getByText('⋯'))
    fireEvent.click(
      within(archivedSection).getByRole('button', { name: 'Unarchive' }),
    )
    await waitFor(() =>
      expect(screen.queryByText('Archived cats (1)')).not.toBeInTheDocument(),
    )
    expect((await dexieStorage.getAccountById(saved.id))?.archived).toBe(false)
  })

  it('edits an account through the card action menu and persists the change', async () => {
    await dexieStorage.initialize()
    const saved = account('biscuit', 'Biscuit')
    await dexieStorage.createAccount(saved)
    setHomeState([saved])
    render(<HomeScreen />)

    const card = screen
      .getByRole('heading', { name: 'Biscuit' })
      .closest('article')!
    fireEvent.click(within(card).getByText('⋯'))
    fireEvent.click(within(card).getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByLabelText(/Nickname/), {
      target: { value: 'Biscuit Bear' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByRole('heading', { name: 'Biscuit Bear' }),
    ).toBeInTheDocument()
    expect(await dexieStorage.getAccountById(saved.id)).toMatchObject({
      id: saved.id,
      nickname: 'Biscuit Bear',
      createdAt: saved.createdAt,
    })
  })

  it('confirms deletion and removes only the selected persisted account', async () => {
    await dexieStorage.initialize()
    const first = account('first', 'Biscuit')
    const second = account('second', 'Muffin')
    await dexieStorage.createAccount(first)
    await dexieStorage.createAccount(second)
    setHomeState([first, second])
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<HomeScreen />)

    const firstCard = screen
      .getByRole('heading', { name: 'Biscuit' })
      .closest('article')!
    fireEvent.click(within(firstCard).getByText('⋯'))
    fireEvent.click(within(firstCard).getByRole('button', { name: 'Delete' }))

    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'Biscuit' }),
      ).not.toBeInTheDocument(),
    )
    expect(confirm).toHaveBeenCalledWith(
      'Permanently delete Biscuit? This cannot be undone.',
    )
    expect(await dexieStorage.getAccountById(first.id)).toBeUndefined()
    expect(await dexieStorage.getAccountById(second.id)).toEqual(second)
  })

  it('loads accounts persisted before application startup', async () => {
    await dexieStorage.initialize()
    const saved = account('persisted', 'Biscuit')
    await dexieStorage.createAccount(saved)

    render(<App />)
    expect(
      await screen.findByRole('heading', { name: 'Biscuit' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('No cats yet. Adopt your first account.'),
    ).not.toBeInTheDocument()
  })

  it('persists the selected theme setting', async () => {
    await dexieStorage.initialize()
    setHomeState([])
    render(<SettingsScreen />)

    fireEvent.change(screen.getByLabelText('Theme'), {
      target: { value: 'dark' },
    })
    await waitFor(() =>
      expect(appStore.getState().settings?.theme).toBe('dark'),
    )
    expect((await dexieStorage.getSettings()).theme).toBe('dark')
  })
})
