import { afterEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import {
  DEFAULT_MODEL_GROUPS,
  DEFAULT_PLAN_PRESETS,
} from '../../src/domain/presets'
import { DexieStorage } from '../../src/services/storage/DexieStorage'
import {
  DEFAULT_SETTINGS,
  PurrcatDatabase,
  PURRCAT_DATABASE_NAME,
} from '../../src/services/storage/PurrcatDatabase'
import { DuplicateAccountIdError } from '../../src/services/storage/StorageService'
import type { Account, Cooldown } from '../../src/domain/types'

const opened: { name: string; storage: DexieStorage }[] = []
let databaseCounter = 0

function createStorage(
  name = `purrcat-storage-test-${databaseCounter++}`,
): DexieStorage {
  const storage = new DexieStorage(name)
  opened.push({ name, storage })
  return storage
}

const account: Account = {
  id: 'account-biscuit',
  nickname: 'Biscuit',
  emailLabel: 'biscuit@example.test',
  plan: 'pro',
  coat: 'calico',
  archived: false,
  createdAt: 1_777_000_000_000,
}

const cooldown: Cooldown = {
  id: 'nap-1',
  accountId: account.id,
  modelGroupId: 'gemini-4-hydrogen',
  hitAt: 1_800_000_000_000,
  resetAt: 1_800_025_200_000,
  precision: 'countdown',
  state: 'active',
  note: 'Ran out mid-session',
}

afterEach(async () => {
  const databases = opened.splice(0)
  for (const entry of databases) {
    entry.storage.close()
  }
  for (const entry of databases) {
    const cleanup = new PurrcatDatabase(entry.name)
    await cleanup.delete()
    cleanup.close()
  }
})

describe('DexieStorage', () => {
  it('replaces all user data atomically and restores defaults on reset', async () => {
    const storage = createStorage()
    await storage.initialize()
    await storage.createAccount(account)
    await storage.createCooldowns([cooldown])
    const changed = { ...account, nickname: 'Mochi', archived: true }
    await storage.replaceAllData({
      accounts: [changed],
      cooldowns: [{ ...cooldown, note: 'Imported' }],
      groups: DEFAULT_MODEL_GROUPS,
      presets: DEFAULT_PLAN_PRESETS,
      settings: { ...DEFAULT_SETTINGS, theme: 'dark' },
    })
    expect(await storage.getAllAccounts()).toEqual([changed])
    expect((await storage.getAllCooldowns())[0].note).toBe('Imported')
    expect((await storage.getSettings()).theme).toBe('dark')
    await storage.resetData()
    expect(await storage.getAllAccounts()).toEqual([])
    expect(await storage.getAllCooldowns()).toEqual([])
    expect(await storage.getModelGroups()).toEqual(DEFAULT_MODEL_GROUPS)
    expect((await storage.getSettings()).theme).toBe('system')
  })

  it('opens schema version 2 and seeds groups, presets and default settings once', async () => {
    const storage = createStorage()
    await Promise.all([storage.initialize(), storage.initialize()])

    expect(storage.database.verno).toBe(2)
    expect(await storage.getModelGroups()).toEqual(DEFAULT_MODEL_GROUPS)
    expect(await storage.getPlanPresets()).toHaveLength(
      DEFAULT_PLAN_PRESETS.length,
    )
    expect(await storage.getSettings()).toMatchObject(DEFAULT_SETTINGS)

    await storage.initialize()
    expect(await storage.database.modelGroups.count()).toBe(
      DEFAULT_MODEL_GROUPS.length,
    )
    expect(await storage.database.planPresets.count()).toBe(
      DEFAULT_PLAN_PRESETS.length,
    )
    expect(await storage.database.settings.count()).toBe(1)
  })

  it('upgrades a version 1 database without losing accounts', async () => {
    const name = `purrcat-storage-v1-${databaseCounter++}`
    const legacy = new Dexie(name)
    legacy.version(1).stores({
      accounts: '&id, archived, nickname',
      modelGroups: '&id, sortOrder',
      planPresets: '[plan+modelGroupId], plan, modelGroupId',
      settings: '&id',
    })
    await legacy.open()
    await legacy.table('accounts').put(account)
    await legacy.table('modelGroups').put({
      ...DEFAULT_MODEL_GROUPS[0],
      name: 'My Gemini group',
    })
    await legacy.table('settings').put({
      id: 'default',
      notifyLeadMs: 0,
      theme: 'dark',
      sound: false,
    })
    legacy.close()

    const upgraded = createStorage(name)
    await upgraded.initialize()
    expect(await upgraded.getAccountById(account.id)).toEqual(account)
    expect((await upgraded.getModelGroups())[0].name).toBe('My Gemini group')
    expect((await upgraded.getSettings()).theme).toBe('dark')
    expect((await upgraded.getSettings()).onboardingComplete).toBe(true)
    expect((await upgraded.getSettings()).haptics).toBe(false)
    expect(upgraded.database.cooldowns).toBeDefined()
    await upgraded.createCooldowns([cooldown])
    expect(await upgraded.getAllCooldowns()).toEqual([cooldown])
  })

  it('does not overwrite customized seed data on a later database initialization', async () => {
    const first = createStorage()
    await first.initialize()
    await first.database.modelGroups.put({
      ...DEFAULT_MODEL_GROUPS[0],
      name: 'My Gemini group',
    })
    await first.database.planPresets.put({
      ...DEFAULT_PLAN_PRESETS[0],
      cooldownMs: 123_456,
    })

    const second = createStorage(opened[0].name)
    await second.initialize()

    expect((await second.getModelGroups())[0].name).toBe('My Gemini group')
    expect(await second.getPlanPresets()).toContainEqual({
      ...DEFAULT_PLAN_PRESETS[0],
      cooldownMs: 123_456,
    })
  })

  it('persists all account fields and rejects a duplicate ID', async () => {
    const storage = createStorage()
    await storage.initialize()
    await storage.createAccount(account)

    expect(await storage.getAccountById(account.id)).toEqual(account)
    expect(await storage.getAllAccounts()).toEqual([account])
    await expect(storage.createAccount(account)).rejects.toBeInstanceOf(
      DuplicateAccountIdError,
    )
  })

  it('persists account edits and preserves an archived account', async () => {
    const storage = createStorage()
    await storage.initialize()
    await storage.createAccount(account)
    const edited = {
      ...account,
      nickname: 'Biscuit Bear',
      plan: 'ultra' as const,
    }
    await storage.updateAccount(edited)
    await storage.updateAccount({ ...edited, archived: true })

    expect(await storage.getAllAccounts()).toEqual([
      { ...edited, archived: true },
    ])
  })

  it('deletes only the requested account', async () => {
    const storage = createStorage()
    await storage.initialize()
    const second = { ...account, id: 'account-muffin', nickname: 'Muffin' }
    await storage.createAccount(account)
    await storage.createAccount(second)
    await storage.deleteAccount(account.id)

    expect(await storage.getAllAccounts()).toEqual([second])
    expect(await storage.getAccountById(account.id)).toBeUndefined()
  })

  it('persists settings updates', async () => {
    const storage = createStorage()
    await storage.initialize()
    const settings = {
      ...DEFAULT_SETTINGS,
      theme: 'dark' as const,
      sound: true,
    }
    await storage.updateSettings(settings)
    expect(await storage.getSettings()).toMatchObject(settings)
  })

  it('persists, edits, clears and deletes cooldown records', async () => {
    const storage = createStorage()
    await storage.initialize()
    await storage.createCooldowns([cooldown])
    expect(await storage.getAllCooldowns()).toEqual([cooldown])

    const edited = { ...cooldown, resetAt: cooldown.resetAt + 60_000 }
    await storage.updateCooldown(edited)
    expect(await storage.getAllCooldowns()).toEqual([edited])
    await storage.updateCooldown({ ...edited, state: 'cleared' })
    expect((await storage.getAllCooldowns())[0].state).toBe('cleared')
    await storage.deleteCooldown(cooldown.id)
    expect(await storage.getAllCooldowns()).toEqual([])
  })

  it('removes cooldown records with a permanently deleted account', async () => {
    const storage = createStorage()
    await storage.initialize()
    await storage.createAccount(account)
    await storage.createCooldowns([cooldown])
    await storage.deleteAccount(account.id)
    expect(await storage.getAllCooldowns()).toEqual([])
  })

  it('preserves account data after closing and reopening the database', async () => {
    const first = createStorage()
    await first.initialize()
    await first.createAccount(account)
    const name = opened.find((entry) => entry.storage === first)?.name
    if (!name) throw new Error('Test database was not registered.')
    first.close()

    const reopened = createStorage(name)
    await reopened.initialize()
    expect(await reopened.getAccountById(account.id)).toEqual(account)
  })

  it('uses an isolated test database name instead of the application database', () => {
    expect(PURRCAT_DATABASE_NAME).toBe('purrcat-local')
    expect(opened.every((entry) => entry.name !== PURRCAT_DATABASE_NAME)).toBe(
      true,
    )
  })
})
