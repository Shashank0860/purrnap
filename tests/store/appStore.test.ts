import { describe, expect, it, vi } from 'vitest'
import type {
  Account,
  Cooldown,
  ModelGroup,
  PlanPreset,
  Settings,
} from '../../src/domain/types'
import {
  DEFAULT_MODEL_GROUPS,
  DEFAULT_PLAN_PRESETS,
} from '../../src/domain/presets'
import { createAppStore } from '../../src/store/appStore'
import type { StorageService } from '../../src/services/storage/StorageService'

const settings: Settings = { notifyLeadMs: 0, theme: 'system', sound: false }

function makeAccount(id = 'account-1'): Account {
  return {
    id,
    nickname: id,
    plan: 'free',
    coat: 'tabby',
    archived: false,
    createdAt: 1_777_000_000_000,
  }
}

function createMemoryStorage(overrides: Partial<StorageService> = {}) {
  const records: Account[] = []
  const cooldownRecords: Cooldown[] = []
  const storage: StorageService = {
    initialize: vi.fn(async () => undefined),
    getAllAccounts: vi.fn(async () => [...records]),
    getAccountById: vi.fn(async (id) =>
      records.find((account) => account.id === id),
    ),
    createAccount: vi.fn(async (account) => {
      records.push(account)
    }),
    updateAccount: vi.fn(async (account) => {
      const index = records.findIndex((item) => item.id === account.id)
      if (index >= 0) records[index] = account
    }),
    deleteAccount: vi.fn(async (id) => {
      const index = records.findIndex((account) => account.id === id)
      if (index >= 0) records.splice(index, 1)
    }),
    getAllCooldowns: vi.fn(async () => [...cooldownRecords]),
    createCooldowns: vi.fn(async (cooldowns) => {
      cooldownRecords.push(...cooldowns)
    }),
    updateCooldown: vi.fn(async (cooldown) => {
      const index = cooldownRecords.findIndex((item) => item.id === cooldown.id)
      if (index >= 0) cooldownRecords[index] = cooldown
    }),
    deleteCooldown: vi.fn(async (id) => {
      const index = cooldownRecords.findIndex((item) => item.id === id)
      if (index >= 0) cooldownRecords.splice(index, 1)
    }),
    getModelGroups: vi.fn(
      async (): Promise<ModelGroup[]> => DEFAULT_MODEL_GROUPS,
    ),
    getPlanPresets: vi.fn(
      async (): Promise<PlanPreset[]> => DEFAULT_PLAN_PRESETS,
    ),
    getSettings: vi.fn(async () => settings),
    updateSettings: vi.fn(async () => undefined),
    ...overrides,
  }
  return { storage, records, cooldownRecords }
}

describe('appStore', () => {
  it('loads accounts and transitions from loading to initialized', async () => {
    const saved = makeAccount()
    const { storage } = createMemoryStorage({
      getAllAccounts: vi.fn(async () => [saved]),
    })
    const store = createAppStore(storage)
    const initialized = store.getState().initialize()

    expect(store.getState().isLoading).toBe(true)
    await initialized
    expect(store.getState()).toMatchObject({
      accounts: [saved],
      modelGroups: DEFAULT_MODEL_GROUPS,
      planPresets: DEFAULT_PLAN_PRESETS,
      settings,
      isLoading: false,
      initialized: true,
      error: null,
    })
  })

  it('does not expose a new account before storage confirms persistence', async () => {
    let finishCreate!: () => void
    const { storage } = createMemoryStorage({
      createAccount: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            finishCreate = resolve
          }),
      ),
    })
    const store = createAppStore(storage)
    await store.getState().initialize()
    const account = makeAccount()
    const saving = store.getState().addAccount(account)

    expect(store.getState().accounts).toEqual([])
    finishCreate()
    await saving
    expect(store.getState().accounts).toEqual([account])
  })

  it('adds an account to state after storage succeeds', async () => {
    const { storage, records } = createMemoryStorage()
    const store = createAppStore(storage)
    await store.getState().initialize()
    const account = makeAccount()

    await store.getState().addAccount(account)
    expect(records).toEqual([account])
    expect(store.getState().accounts).toEqual([account])
  })

  it('loads cooldowns at initialization and persists add, clear and delete mutations first', async () => {
    const cooldown: Cooldown = {
      id: 'nap-1',
      accountId: 'account-1',
      modelGroupId: 'gemini-4-hydrogen',
      hitAt: 1_800_000_000_000,
      resetAt: 1_800_025_200_000,
      precision: 'countdown',
      state: 'active',
    }
    const { storage, cooldownRecords } = createMemoryStorage({
      getAllCooldowns: vi.fn(async () => [...cooldownRecords]),
    })
    const store = createAppStore(storage)
    await store.getState().initialize()
    expect(store.getState().cooldowns).toEqual([])

    await store.getState().addCooldowns([cooldown])
    expect(storage.createCooldowns).toHaveBeenCalledWith([cooldown])
    expect(store.getState().cooldowns).toEqual([cooldown])

    await store.getState().clearCooldown(cooldown.id)
    expect(store.getState().cooldowns[0].state).toBe('cleared')
    expect(storage.updateCooldown).toHaveBeenCalledWith({
      ...cooldown,
      state: 'cleared',
    })

    await store.getState().deleteCooldown(cooldown.id)
    expect(store.getState().cooldowns).toEqual([])
    expect(storage.deleteCooldown).toHaveBeenCalledWith(cooldown.id)
  })

  it('updates an account after storage succeeds', async () => {
    const account = makeAccount()
    const { storage } = createMemoryStorage({
      getAllAccounts: vi.fn(async () => [account]),
    })
    const store = createAppStore(storage)
    await store.getState().initialize()
    const edited = { ...account, nickname: 'Biscuit', plan: 'pro' as const }

    await store.getState().updateAccount(edited)
    expect(storage.updateAccount).toHaveBeenCalledWith(edited)
    expect(store.getState().accounts).toEqual([edited])
  })

  it('archives and restores accounts through persisted updates', async () => {
    const account = makeAccount()
    const records = [account]
    const { storage } = createMemoryStorage({
      getAllAccounts: vi.fn(async () => [...records]),
      updateAccount: vi.fn(async (next) => {
        records[0] = next
      }),
    })
    const store = createAppStore(storage)
    await store.getState().initialize()

    await store.getState().archiveAccount(account.id)
    expect(store.getState().accounts[0].archived).toBe(true)
    await store.getState().unarchiveAccount(account.id)
    expect(store.getState().accounts[0].archived).toBe(false)
    expect(storage.updateAccount).toHaveBeenCalledTimes(2)
  })

  it('deletes an account from persisted storage before removing it from state', async () => {
    const account = makeAccount()
    const { storage, records } = createMemoryStorage({
      getAllAccounts: vi.fn(async () => [account]),
    })
    const store = createAppStore(storage)
    await store.getState().initialize()
    await store.getState().deleteAccount(account.id)

    expect(storage.deleteAccount).toHaveBeenCalledWith(account.id)
    expect(records).toEqual([])
    expect(store.getState().accounts).toEqual([])
  })

  it('prevents duplicate account IDs before calling storage', async () => {
    const account = makeAccount()
    const { storage } = createMemoryStorage({
      getAllAccounts: vi.fn(async () => [account]),
    })
    const store = createAppStore(storage)
    await store.getState().initialize()

    await expect(store.getState().addAccount(account)).rejects.toThrow(
      'already exists',
    )
    expect(storage.createAccount).not.toHaveBeenCalled()
    expect(store.getState().error).toContain('already exists')
  })

  it('represents initialization and mutation storage errors in state', async () => {
    const initializationError = new Error('IndexedDB is unavailable')
    const failedInitialization = createAppStore(
      createMemoryStorage({
        getAllAccounts: vi.fn(async () => {
          throw initializationError
        }),
      }).storage,
    )
    await failedInitialization.getState().initialize()
    expect(failedInitialization.getState()).toMatchObject({
      initialized: false,
      isLoading: false,
      error: 'IndexedDB is unavailable',
    })

    const storageError = new Error('Disk quota reached')
    const { storage } = createMemoryStorage({
      createAccount: vi.fn(async () => {
        throw storageError
      }),
    })
    const store = createAppStore(storage)
    await store.getState().initialize()
    await expect(store.getState().addAccount(makeAccount())).rejects.toBe(
      storageError,
    )
    expect(store.getState().error).toBe('Disk quota reached')
    expect(store.getState().accounts).toEqual([])
  })
})
