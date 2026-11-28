import { afterEach, describe, expect, it } from 'vitest'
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
import type { Account } from '../../src/domain/types'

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
  it('opens schema version 1 and seeds groups, presets and default settings once', async () => {
    const storage = createStorage()
    await Promise.all([storage.initialize(), storage.initialize()])

    expect(storage.database.verno).toBe(1)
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
