import {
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
import { DEFAULT_MODEL_GROUPS } from '../../src/domain/presets'
import type { Account } from '../../src/domain/types'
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

function setHomeState(accounts: Account[]) {
  appStore.setState({
    accounts,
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
    expect(screen.getAllByText('Gemini 4 Hydrogen · Ready')).toHaveLength(2)
    expect(screen.getByText('2')).toBeInTheDocument()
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
    render(<HomeScreen />)

    fireEvent.change(screen.getByLabelText('Theme'), {
      target: { value: 'dark' },
    })
    await waitFor(() =>
      expect(appStore.getState().settings?.theme).toBe('dark'),
    )
    expect((await dexieStorage.getSettings()).theme).toBe('dark')
  })
})
