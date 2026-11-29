import type {
  Account,
  Cooldown,
  ModelGroup,
  PlanPreset,
  Settings,
} from '../../domain/types'
import {
  DEFAULT_MODEL_GROUPS,
  DEFAULT_PLAN_PRESETS,
} from '../../domain/presets'
import {
  AccountNotFoundError,
  DuplicateAccountIdError,
  StorageError,
  type StorageService,
} from './StorageService'
import {
  DEFAULT_SETTINGS,
  PurrcatDatabase,
  SETTINGS_RECORD_ID,
  type SettingsRecord,
} from './PurrcatDatabase'

export class DexieStorage implements StorageService {
  readonly database: PurrcatDatabase
  private initialization?: Promise<void>

  constructor(databaseName?: string) {
    this.database = new PurrcatDatabase(databaseName)
  }

  initialize(): Promise<void> {
    if (!this.initialization) {
      this.initialization = this.withError('initialize', async () => {
        await this.database.open()
        await this.database.transaction(
          'rw',
          this.database.accounts,
          this.database.cooldowns,
          this.database.modelGroups,
          this.database.planPresets,
          this.database.settings,
          async () => {
            if ((await this.database.modelGroups.count()) === 0) {
              await this.database.modelGroups.bulkAdd(DEFAULT_MODEL_GROUPS)
            }
            if ((await this.database.planPresets.count()) === 0) {
              await this.database.planPresets.bulkAdd(DEFAULT_PLAN_PRESETS)
            }
            if ((await this.database.settings.count()) === 0) {
              const settings: SettingsRecord = {
                id: SETTINGS_RECORD_ID,
                ...DEFAULT_SETTINGS,
              }
              await this.database.settings.add(settings)
            } else {
              const savedSettings = await this.database.settings.get(
                SETTINGS_RECORD_ID,
              )
              if (
                savedSettings &&
                (savedSettings.onboardingComplete === undefined ||
                  savedSettings.haptics === undefined)
              ) {
                const hasExistingData =
                  (await this.database.accounts.count()) > 0 ||
                  (await this.database.cooldowns.count()) > 0
                await this.database.settings.update(SETTINGS_RECORD_ID, {
                  onboardingComplete:
                    savedSettings.onboardingComplete ?? hasExistingData,
                  haptics: savedSettings.haptics ?? false,
                })
              }
            }
          },
        )
      }).catch((error: unknown) => {
        this.initialization = undefined
        throw error
      })
    }
    return this.initialization
  }

  getAllAccounts(): Promise<Account[]> {
    return this.withError('get all accounts', () =>
      this.database.accounts.toArray(),
    )
  }

  getAccountById(id: string): Promise<Account | undefined> {
    return this.withError('get account', () => this.database.accounts.get(id))
  }

  createAccount(account: Account): Promise<void> {
    return this.withError('create account', async () => {
      await this.database.transaction(
        'rw',
        this.database.accounts,
        async () => {
          if (await this.database.accounts.get(account.id)) {
            throw new DuplicateAccountIdError(account.id)
          }
          await this.database.accounts.add(account)
        },
      )
    })
  }

  updateAccount(account: Account): Promise<void> {
    return this.withError('update account', async () => {
      await this.database.transaction(
        'rw',
        this.database.accounts,
        async () => {
          if (!(await this.database.accounts.get(account.id))) {
            throw new AccountNotFoundError(account.id)
          }
          await this.database.accounts.put(account)
        },
      )
    })
  }

  deleteAccount(id: string): Promise<void> {
    return this.withError('delete account', async () => {
      await this.database.transaction(
        'rw',
        this.database.accounts,
        this.database.cooldowns,
        async () => {
          await this.database.accounts.delete(id)
          await this.database.cooldowns.where('accountId').equals(id).delete()
        },
      )
    })
  }

  getAllCooldowns(): Promise<Cooldown[]> {
    return this.withError('get cooldowns', () =>
      this.database.cooldowns.toArray(),
    )
  }

  createCooldowns(cooldowns: Cooldown[]): Promise<void> {
    return this.withError('create cooldowns', async () => {
      await this.database.transaction(
        'rw',
        this.database.cooldowns,
        async () => {
          const ids = new Set<string>()
          for (const cooldown of cooldowns) {
            if (
              ids.has(cooldown.id) ||
              (await this.database.cooldowns.get(cooldown.id))
            ) {
              throw new Error(`Cooldown ID "${cooldown.id}" already exists.`)
            }
            ids.add(cooldown.id)
          }
          await this.database.cooldowns.bulkAdd(cooldowns)
        },
      )
    })
  }

  updateCooldown(cooldown: Cooldown): Promise<void> {
    return this.withError('update cooldown', async () => {
      await this.database.transaction(
        'rw',
        this.database.cooldowns,
        async () => {
          if (!(await this.database.cooldowns.get(cooldown.id))) {
            throw new Error(`Cooldown "${cooldown.id}" was not found.`)
          }
          await this.database.cooldowns.put(cooldown)
        },
      )
    })
  }

  deleteCooldown(id: string): Promise<void> {
    return this.withError('delete cooldown', () =>
      this.database.cooldowns.delete(id),
    )
  }

  getModelGroups(): Promise<ModelGroup[]> {
    return this.withError('get model groups', async () =>
      (await this.database.modelGroups.toArray()).sort(
        (left, right) => left.sortOrder - right.sortOrder,
      ),
    )
  }

  getPlanPresets(): Promise<PlanPreset[]> {
    return this.withError('get plan presets', () =>
      this.database.planPresets.toArray(),
    )
  }

  getSettings(): Promise<Settings> {
    return this.withError('get settings', async () => {
      const row = await this.database.settings.get(SETTINGS_RECORD_ID)
      if (!row) throw new Error('Settings have not been initialized.')
      return {
        notifyLeadMs: row.notifyLeadMs,
        quietHours: row.quietHours,
        theme: row.theme,
        sound: row.sound,
        onboardingComplete: row.onboardingComplete,
        haptics: row.haptics,
      }
    })
  }

  updateSettings(settings: Settings): Promise<void> {
    return this.withError('update settings', async () => {
      await this.database.settings.put({ id: SETTINGS_RECORD_ID, ...settings })
    })
  }

  saveModelGroups(groups: ModelGroup[]): Promise<void> {
    return this.withError('save model groups', async () => {
      await this.database.transaction(
        'rw',
        this.database.modelGroups,
        async () => {
          await this.database.modelGroups.clear()
          await this.database.modelGroups.bulkAdd(groups)
        },
      )
    })
  }

  savePlanPresets(presets: PlanPreset[]): Promise<void> {
    return this.withError('save plan presets', async () => {
      await this.database.transaction(
        'rw',
        this.database.planPresets,
        async () => {
          await this.database.planPresets.clear()
          if (presets.length) await this.database.planPresets.bulkAdd(presets)
        },
      )
    })
  }

  replaceAllData(data: {
    accounts: Account[]
    cooldowns: Cooldown[]
    groups: ModelGroup[]
    presets: PlanPreset[]
    settings: Settings
  }): Promise<void> {
    return this.withError('import backup', async () => {
      await this.database.transaction(
        'rw',
        this.database.accounts,
        this.database.cooldowns,
        this.database.modelGroups,
        this.database.planPresets,
        this.database.settings,
        async () => {
          await Promise.all([
            this.database.accounts.clear(),
            this.database.cooldowns.clear(),
            this.database.modelGroups.clear(),
            this.database.planPresets.clear(),
            this.database.settings.clear(),
          ])
          if (data.accounts.length)
            await this.database.accounts.bulkAdd(data.accounts)
          if (data.cooldowns.length)
            await this.database.cooldowns.bulkAdd(data.cooldowns)
          if (data.groups.length)
            await this.database.modelGroups.bulkAdd(data.groups)
          if (data.presets.length)
            await this.database.planPresets.bulkAdd(data.presets)
          await this.database.settings.add({
            id: SETTINGS_RECORD_ID,
            ...data.settings,
          })
        },
      )
    })
  }

  resetData(): Promise<void> {
    return this.replaceAllData({
      accounts: [],
      cooldowns: [],
      groups: DEFAULT_MODEL_GROUPS,
      presets: DEFAULT_PLAN_PRESETS,
      settings: DEFAULT_SETTINGS,
    })
  }

  close(): void {
    this.database.close()
    this.initialization = undefined
  }

  private async withError<T>(
    operation: string,
    action: () => Promise<T>,
  ): Promise<T> {
    try {
      return await action()
    } catch (error) {
      if (
        error instanceof StorageError ||
        error instanceof DuplicateAccountIdError ||
        error instanceof AccountNotFoundError
      ) {
        throw error
      }
      throw new StorageError(operation, error)
    }
  }
}

export const dexieStorage = new DexieStorage()
