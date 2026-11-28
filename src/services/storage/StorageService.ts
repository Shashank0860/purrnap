import type {
  Account,
  Cooldown,
  ModelGroup,
  PlanPreset,
  Settings,
} from '../../domain/types'

export interface StorageService {
  initialize(): Promise<void>
  getAllAccounts(): Promise<Account[]>
  getAccountById(id: string): Promise<Account | undefined>
  createAccount(account: Account): Promise<void>
  updateAccount(account: Account): Promise<void>
  deleteAccount(id: string): Promise<void>
  getAllCooldowns(): Promise<Cooldown[]>
  createCooldowns(cooldowns: Cooldown[]): Promise<void>
  updateCooldown(cooldown: Cooldown): Promise<void>
  deleteCooldown(id: string): Promise<void>
  getModelGroups(): Promise<ModelGroup[]>
  getPlanPresets(): Promise<PlanPreset[]>
  getSettings(): Promise<Settings>
  updateSettings(settings: Settings): Promise<void>
  saveModelGroups?(groups: ModelGroup[]): Promise<void>
  savePlanPresets?(presets: PlanPreset[]): Promise<void>
  replaceAllData?(data: {
    accounts: Account[]
    cooldowns: Cooldown[]
    groups: ModelGroup[]
    presets: PlanPreset[]
    settings: Settings
  }): Promise<void>
  resetData?(): Promise<void>
}

export class StorageError extends Error {
  readonly operation: string

  constructor(operation: string, cause: unknown) {
    super(`Local storage operation "${operation}" failed.`, { cause })
    this.name = 'StorageError'
    this.operation = operation
  }
}

export class DuplicateAccountIdError extends Error {
  constructor(id: string) {
    super(`An account with ID "${id}" already exists.`)
    this.name = 'DuplicateAccountIdError'
  }
}

export class AccountNotFoundError extends Error {
  constructor(id: string) {
    super(`Account "${id}" was not found.`)
    this.name = 'AccountNotFoundError'
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'An unexpected local storage error occurred.'
}
